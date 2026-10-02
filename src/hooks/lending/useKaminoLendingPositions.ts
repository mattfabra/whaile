/**
 * useKaminoLendingPositions — fonte on-chain das posições de lending Kamino,
 * cruzada com o principal registrado em `rwa_investments` (asset
 * 'KAMINO-LENDING-<TOKEN>'). O `amount` exibido nunca fica abaixo do valor
 * que o usuário pediu para emprestar — o on-chain só serve para (a) detectar
 * posição zerada e (b) computar rendimento acima do principal.
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchKaminoObligation, type KaminoObRow } from '@/services/solana/kaminoKtx';
import { supabase } from '@/integrations/supabase/client';
import { getPendingLendingByToken, clearPendingLending } from '@/lib/lending/pendingLendingLedger';
import { getLendingBasisByToken } from '@/lib/lending/lendingBasisLedger';

/** Posição de lending com dados de rendimento real. */
/** Abaixo disso (em US$) a posição é poeira e conta como zerada. */

/** Resgates totais recentes: escondidos na hora, sem esperar a rede. */
const recentlyClosed = new Map<string, number>();
const CLOSED_HIDE_MS = 60_000;
export function markLendingPositionClosed(wallet: string, token: string) {
  recentlyClosed.set(`${wallet}:${token}`, Date.now());
  window.dispatchEvent(new CustomEvent('kamino-lending-closed'));
}
function isRecentlyClosed(wallet: string, token: string) {
  const ts = recentlyClosed.get(`${wallet}:${token}`);
  if (!ts) return false;
  if (Date.now() - ts > CLOSED_HIDE_MS) { recentlyClosed.delete(`${wallet}:${token}`); return false; }
  return true;
}

export interface KaminoLendingPosition extends KaminoObRow {
  /** Principal registrado (banco ou base local do aparelho). */
  principal: number;
  /** Rendimento REAL acumulado no token (on-chain - principal, floor 0). */
  earningsAmount: number;
  /** true quando existe principal conhecido — sem isso, rendimento é desconhecido. */
  principalKnown: boolean;
}

export function useKaminoLendingPositions(wallet: string | null | undefined) {
  const [positions, setPositions] = useState<KaminoLendingPosition[]>([]);

  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!wallet) { setPositions([]); setHasLoaded(true); return; }
    setLoading(true);
    try {
      const [obligation, dbRes] = await Promise.all([
        fetchKaminoObligation(wallet),
        supabase
          .from('rwa_investments' as any)
          .select('asset, amount_usdc')
          .eq('wallet_address', wallet)
          .like('asset', 'KAMINO-LENDING-%'),
      ]);

      // Leitura falhou: mantemos o que já estava na tela em vez de zerar.
      if (!obligation.ok) return;

      const onchainByToken = new Map<string, KaminoObRow>();
      for (const d of obligation.deposits) onchainByToken.set(d.token, d);

      // Somatório do principal por token a partir do DB.
      const principalByToken = new Map<string, number>();
      if (!dbRes.error && Array.isArray(dbRes.data)) {
        for (const row of dbRes.data as any[]) {
          const asset: string = row?.asset || '';
          const token = asset.replace(/^KAMINO-LENDING-/, '');
          const amount = Number(row?.amount_usdc || 0);
          principalByToken.set(token, (principalByToken.get(token) || 0) + amount);
        }
      }

      // Base local do aparelho: principal registrado a cada depósito/resgate.
      // Usada quando o banco não tem o registro, para o rendimento não ser
      // calculado contra principal zero.
      for (const [token, basis] of getLendingBasisByToken(wallet)) {
        if (!(basis > 0)) continue;
        principalByToken.set(token, Math.max(principalByToken.get(token) || 0, basis));
      }

      // Empréstimos recém confirmados que o Kamino ainda não indexou servem de
      // piso temporário. Cada pendente guarda o total esperado após o aporte.
      const pending = getPendingLendingByToken(wallet);
      for (const [token, expectedTotal] of pending) {
        const onchain = onchainByToken.get(token)?.amount || 0;
        if (onchain >= expectedTotal - 1e-9) {
          clearPendingLending(wallet, token);
          pending.delete(token);
          continue;
        }
      }

      const tokens = new Set<string>([
        ...onchainByToken.keys(),
        ...principalByToken.keys(),
      ]);

      const merged: KaminoLendingPosition[] = [];
      for (const token of tokens) {
        const onchain = onchainByToken.get(token);
        const onchainAmount = onchain?.amount || 0;
        const principal = principalByToken.get(token) || 0;

        const hasPendingDeposit = pending.has(token);

        // Resgatada há pouco: só fica oculta se a rede mostrar posição
        // estritamente zerada. Com resto, o card aparece com o valor exato.
        // Um depósito novo (pendente) cancela a ocultação na hora.
        if (hasPendingDeposit) recentlyClosed.delete(`${wallet}:${token}`);
        const zeroEps = token === 'SOL' ? 1e-9 : 1e-6;
        if (!hasPendingDeposit && isRecentlyClosed(wallet, token) && onchainAmount < zeroEps) continue;
        if (onchainAmount <= 0 && !hasPendingDeposit) continue;

        // A verdade é a rede. Registro sem posição on-chain só é exibido
        // enquanto houver depósito recém confirmado aguardando indexação —
        // fora disso é resíduo e não pode inflar o patrimônio.
        if (onchainAmount <= 0 && !hasPendingDeposit) continue;
        if (onchainAmount <= 0 && principal <= 0) continue;

        // Durante a janela de indexação, o principal acumulado é o valor mínimo
        // esperado da posição. Isso mantém a transferência neutra no patrimônio:
        // o token sai da carteira e entra na posição Kamino pelo mesmo valor.
        // Assim que a rede alcançar esse total, ela volta a ser a única fonte.
        const pendingFloor = hasPendingDeposit ? (pending.get(token) || 0) : 0;
        const displayAmount = Math.max(onchainAmount, pendingFloor);
        const scale = 1;
        // Principal nunca pode ultrapassar o que existe na rede, senão o
        // rendimento fica negativo (zerado) ou o patrimônio infla.
        const basis = principal > 0 ? Math.min(principal, displayAmount) : 0;
        const principalKnown = basis > 0;
        const earningsAmount = principalKnown ? Math.max(0, displayAmount - basis) : 0;

        merged.push({
          token,
          mint: onchain?.mint || '',
          amount: displayAmount,
          valueUsd: onchain && onchainAmount > 0
            ? onchain.valueUsd * (displayAmount / onchainAmount) * scale
            : displayAmount,
          principal: basis,
          earningsAmount,
          principalKnown,
        });
      }


      setPositions(merged);
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [wallet]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const h = () => { void refresh(); };
    const hide = () => {
      if (!wallet) return;
      // Esconde só o que já está zerado; o resto é confirmado pela leitura nova.
      setPositions((prev) => prev.filter((p) => !(isRecentlyClosed(wallet, p.token) && p.amount < (p.token === 'SOL' ? 1e-9 : 1e-6))));
      void refresh();
    };
    window.addEventListener('portfolio-updated', h);
    window.addEventListener('kamino-lending-closed', hide);
    return () => {
      window.removeEventListener('portfolio-updated', h);
      window.removeEventListener('kamino-lending-closed', hide);
    };
  }, [refresh, wallet]);

  return { positions, loading, refresh, isReady: hasLoaded && !loading };
}

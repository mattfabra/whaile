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
      // Usada apenas quando o banco não tem o registro, para o rendimento não
      // ser calculado contra principal zero. Nunca aumenta o valor exibido.
      for (const [token, basis] of getLendingBasisByToken(wallet)) {
        if (!(basis > 0)) continue;
        principalByToken.set(token, Math.max(principalByToken.get(token) || 0, basis));
      }

      // Empréstimos recém confirmados que o Kamino ainda não indexou: servem de
      // piso temporário APENAS enquanto a rede ainda não mostra a posição.
      const pending = getPendingLendingByToken(wallet);
      for (const [token] of pending) {
        const onchain = onchainByToken.get(token)?.amount || 0;
        if (onchain > 0) clearPendingLending(wallet, token);
      }

      const tokens = new Set<string>([
        ...onchainByToken.keys(),
        ...pending.keys(),
      ]);

      const merged: KaminoLendingPosition[] = [];
      for (const token of tokens) {
        const onchain = onchainByToken.get(token);
        const onchainAmount = onchain?.amount || 0;

        // A verdade é a rede: o valor exibido é sempre o saldo on-chain.
        // Registro local/banco só aparece na janela curta entre a confirmação
        // do depósito e a indexação do protocolo — nunca infla a posição.
        const pendingAmount = pending.get(token) || 0;
        const displayAmount = onchainAmount > 0 ? onchainAmount : pendingAmount;
        if (!(displayAmount > 0)) continue;

        // Principal nunca pode ultrapassar o que existe on-chain; do contrário
        // resíduos antigos zeram o rendimento real.
        const rawPrincipal = principalByToken.get(token) || 0;
        const principal =
          onchainAmount > 0 ? Math.min(rawPrincipal, onchainAmount) : pendingAmount;
        const principalKnown = principal > 0;
        const earningsAmount = principalKnown ? Math.max(0, onchainAmount - principal) : 0;

        merged.push({
          token,
          mint: onchain?.mint || '',
          amount: displayAmount,
          valueUsd: onchain ? onchain.valueUsd : displayAmount,
          principal,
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
    const h = () => { setTimeout(() => void refresh(), 2500); };
    window.addEventListener('portfolio-updated', h);
    return () => window.removeEventListener('portfolio-updated', h);
  }, [refresh]);

  return { positions, loading, refresh, isReady: hasLoaded && !loading };
}

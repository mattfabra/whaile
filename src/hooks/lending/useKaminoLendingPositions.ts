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

      // Empréstimos recém enviados que o Kamino/banco ainda não refletem:
      // servem de piso para o valor exibido, evitando queda temporária do
      // Portfolio Value. Descartados assim que a posição real já cobre o valor.
      // Base local do aparelho: principal registrado a cada depósito/resgate.
      // Usada quando o banco não tem o registro, para o rendimento não ser
      // calculado contra principal zero (o que mostraria o depósito inteiro
      // como se fosse lucro).
      for (const [token, basis] of getLendingBasisByToken(wallet)) {
        if (!(basis > 0)) continue;
        principalByToken.set(token, Math.max(principalByToken.get(token) || 0, basis));
      }

      const pending = getPendingLendingByToken(wallet);
      for (const [token, amount] of pending) {
        const onchain = obligation.deposits.find((d) => d.token === token)?.amount || 0;
        const known = Math.max(principalByToken.get(token) || 0, onchain);
        if (known >= amount - 1e-9) {
          clearPendingLending(wallet, token);
          continue;
        }
        principalByToken.set(token, amount);
      }


      // On-chain positions com principal do DB como piso do valor exibido.
      const merged: KaminoLendingPosition[] = obligation.deposits
        .filter((d) => d.amount > 0 || (principalByToken.get(d.token) || 0) > 0)
        .map((d) => {
          const principal = principalByToken.get(d.token) || 0;
          const displayAmount = Math.max(d.amount, principal);
          const scale = d.amount > 0 ? displayAmount / d.amount : 1;
          // Rendimento real: só quando on-chain já supera o principal.
          // Antes disso (slippage recovery) mostra 0 em vez de negativo.
          // Sem principal conhecido não dá para afirmar rendimento: fica 0.
          const principalKnown = principal > 0;
          const earningsAmount = principalKnown ? Math.max(0, d.amount - principal) : 0;
          return {
            ...d,
            amount: displayAmount,
            valueUsd: d.valueUsd * scale,
            principal,
            earningsAmount,
            principalKnown,
          };
        });

      // Se o DB tem principal para um token que a chain retornou 0/ausente,
      // ainda exibimos como posição ativa (valor será só o principal).
      for (const [token, principal] of principalByToken) {
        if (principal <= 0) continue;
        if (merged.some((m) => m.token === token)) continue;
        merged.push({
          token, mint: '', amount: principal, valueUsd: principal,
          principal, earningsAmount: 0, principalKnown: true,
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

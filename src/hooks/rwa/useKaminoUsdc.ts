/**
 * useKaminoUsdc — "Dólar Rendendo" (Produto 1 / Renda Real)
 *
 * Fonte de saldo: kamino-ktx/obligation (on-chain via edge function).
 * Fallback: soma de rwa_investments.amount_usdc onde asset='KAMINO-USDC'.
 *
 * Depósito/Resgate via Kamino KTX REST (sem dependência do legado kamino-proxy),
 * assinatura via useSolanaSign (Privy).
 */
import { useCallback, useEffect, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import {
  buildKaminoDeposit,
  buildKaminoWithdraw,
  fetchKaminoObligation,
  sendSignedTx,
} from '@/services/solana/kaminoKtx';

export type RwaStatus = 'idle' | 'loading' | 'depositing' | 'withdrawing' | 'success' | 'error';

export interface UseRwaProduct {
  balance: number;
  status: RwaStatus;
  error: string | null;
  firstDepositAt: string | null;
  apy: number;
  deposit: (amountUsdc: number) => Promise<{ success: boolean; error?: string; txSignature?: string }>;
  withdraw: () => Promise<{ success: boolean; error?: string; txSignature?: string }>;
  refresh: () => Promise<void>;
}

const KAMINO_ASSET = 'KAMINO-USDC';
const KAMINO_APY = 6; // % a.a.

export const useKaminoUsdc = (): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const [balance, setBalance] = useState(0);
  const [firstDepositAt, setFirstDepositAt] = useState<string | null>(null);
  const [status, setStatus] = useState<RwaStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!address) { setBalance(0); setFirstDepositAt(null); return; }
    setStatus((s) => (s === 'idle' || s === 'success' || s === 'error' ? 'loading' : s));

    const [obligation, dbRows] = await Promise.all([
      fetchKaminoObligation(address),
      supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, created_at')
        .eq('wallet_address', address)
        .eq('asset', KAMINO_ASSET)
        .order('created_at', { ascending: true }),
    ]);

    let dbBalance = 0;
    let earliest: string | null = null;
    if (!dbRows.error && Array.isArray(dbRows.data)) {
      dbBalance = dbRows.data.reduce((sum, r: any) => sum + Number(r?.amount_usdc || 0), 0);
      if (dbBalance < 0) dbBalance = 0;
      earliest = (dbRows.data[0] as any)?.created_at || null;
    }
    const onchain = obligation.depositedUsdc || 0;
    const finalBal = Math.max(onchain, dbBalance);
    console.log('[useKaminoUsdc] refresh', { wallet: address, onchain, dbBalance, finalBal, earliest });
    setBalance(finalBal);
    setFirstDepositAt(earliest);
    setStatus('idle');
  }, [address]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const h = () => { setTimeout(() => void refresh(), 2500); };
    window.addEventListener('portfolio-updated', h);
    return () => window.removeEventListener('portfolio-updated', h);
  }, [refresh]);

  const deposit = useCallback(
    async (amountUsdc: number) => {
      if (!address) return { success: false, error: 'Carteira não conectada' };
      setStatus('depositing');
      setError(null);
      try {
        const tx = await buildKaminoDeposit(new PublicKey(address), amountUsdc);
        const signed = await signVersionedTx(tx, address);
        const result = await sendSignedTx(signed);
        if (!result.success) throw new Error(result.error || 'Erro ao depositar');

        console.log('[KaminoLending] transação confirmada:', result.txSignature);
        console.log('[KaminoLending] inserindo em rwa_investments...', { wallet: address, amountUsdc });
        const { error: insertError, data: insertData } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: KAMINO_ASSET,
            amount_usdc: amountUsdc,
            amount_usdy: amountUsdc,
            tx_hash: result.txSignature || null,
          })
          .select();
        if (insertError) {
          console.error('[KaminoLending] FALHA insert rwa_investments:', insertError);
        } else {
          console.log('[KaminoLending] insert ok:', insertData);
        }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'kamino-usdc-deposit' },
        }));
        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        await refresh();
        return { success: true, txSignature: result.txSignature };
      } catch (e: any) {
        const msg = e?.message || 'Erro ao depositar';
        setError(msg);
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
        return { success: false, error: msg };
      }
    },
    [address, signVersionedTx, refresh],
  );

  const withdraw = useCallback(async () => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    setStatus('withdrawing');
    setError(null);
    try {
      const obligation = await fetchKaminoObligation(address);
      const amountToWithdraw = Math.floor(Math.max(obligation.depositedUsdc || 0, balance || 0) * 1e6) / 1e6;
      if (!(amountToWithdraw > 0)) throw new Error('Nenhuma posição Kamino encontrada para resgatar');

      const tx = await buildKaminoWithdraw(new PublicKey(address), amountToWithdraw);
      const signed = await signVersionedTx(tx, address);
      const result = await sendSignedTx(signed);
      if (!result.success) throw new Error(result.error || 'Erro ao resgatar');

      console.log('[KaminoLending] resgate confirmado:', result.txSignature);
      console.log('[KaminoLending] deletando de rwa_investments...', { wallet: address });
      const { error: delError, data: delData } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .eq('asset', KAMINO_ASSET)
        .select();
      if (delError) {
        console.error('[KaminoLending] FALHA delete rwa_investments:', delError);
      } else {
        console.log('[KaminoLending] delete ok, rows removidas:', delData?.length ?? 0);
      }

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'kamino-usdc-withdraw', amountUsdc: amountToWithdraw },
      }));
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      setBalance(0);
      void refresh();
      return { success: true, txSignature: result.txSignature };
    } catch (e: any) {
      const msg = e?.message || 'Erro ao resgatar';
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, balance, signVersionedTx, refresh]);

  return { balance, status, error, firstDepositAt, apy: KAMINO_APY, deposit, withdraw, refresh };
};

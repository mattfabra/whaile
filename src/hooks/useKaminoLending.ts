import { useState, useEffect, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import {
  buildKaminoDepositTx, buildKaminoWithdrawTx,
  getKaminoBalance, sendKaminoTransaction,
} from '@/services/solana/kaminoLending';

export const useKaminoLending = () => {
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();

  const fetchBalance = useCallback(async () => {
    console.log('[KaminoLending] hook iniciado, wallet:', address);
    if (!address) { setBalance(0); return; }
    setIsLoading(true);
    console.log('[KaminoLending] buscando posição...');
    let onchain = 0;
    try { onchain = await getKaminoBalance(address); }
    catch (e) { console.warn('[KaminoLending] On-chain balance fetch error:', e); }

    // Supabase fallback: sum of all recorded deposits (positive) and withdrawals (negative)
    let dbBalance = 0;
    try {
      const { data, error } = await supabase
        .from('rwa_investments' as any)
        .select('amount_usdc')
        .eq('wallet_address', address)
        .eq('asset', 'KAMINO-USDC');
      console.log('[KaminoLending] resultado Supabase:', { data, error });
      if (!error && Array.isArray(data)) {
        dbBalance = data.reduce((sum, row: any) => sum + Number(row?.amount_usdc || 0), 0);
        if (dbBalance < 0) dbBalance = 0;
      }
    } catch (e) { console.warn('[KaminoLending] DB balance fallback error:', e); }

    const finalBalance = Math.max(onchain, dbBalance);
    console.log('[KaminoLending] balance:', { onchain, dbBalance, finalBalance });
    setBalance(finalBalance);
    setIsLoading(false);
  }, [address]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);
  useEffect(() => {
    const handler = () => setTimeout(fetchBalance, 3000);
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalance]);

  const deposit = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    try {
      const tx = await buildKaminoDepositTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendKaminoTransaction(signedTx);
      if (result.success) {
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address, asset: 'KAMINO-USDC',
            amount_usdc: amountUsdc, amount_usdy: amountUsdc,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[Kamino] Failed to save:', e); }
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'kamino-deposit' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao depositar' };
    }
  };

  const withdraw = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    try {
      const tx = await buildKaminoWithdrawTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendKaminoTransaction(signedTx);
      if (result.success) {
        // Record withdrawal as negative amount so DB fallback stays in sync
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address, asset: 'KAMINO-USDC',
            amount_usdc: -Math.abs(amountUsdc), amount_usdy: 0,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[Kamino] Failed to save withdrawal:', e); }
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'kamino-withdraw' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao resgatar' };
    }
  };

  return { balance, isLoading, deposit, withdraw, refetch: fetchBalance };
};

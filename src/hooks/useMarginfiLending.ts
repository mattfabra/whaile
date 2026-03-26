import { useState, useEffect, useCallback } from 'react';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWallets } from '@privy-io/react-auth';
import { supabase } from '@/integrations/supabase/client';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import {
  buildMarginfiDepositTx, buildMarginfiWithdrawTx,
  getMarginfiBalance, sendMarginfiTransaction,
} from '@/services/solana/marginfiLending';

export const useMarginfiLending = () => {
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();
  const { wallets } = useWallets();

  const fetchBalance = useCallback(async () => {
    if (!address) { setBalance(0); return; }
    setIsLoading(true);
    try { setBalance(await getMarginfiBalance(address)); }
    catch (e) { console.warn('[Marginfi] Balance fetch error:', e); setBalance(0); }
    finally { setIsLoading(false); }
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
      const tx = await buildMarginfiDepositTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendMarginfiTransaction(signedTx);
      if (result.success) {
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address, asset: 'MARGINFI-USDC',
            amount_usdc: amountUsdc, amount_usdy: amountUsdc,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[Marginfi] Failed to save:', e); }
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'marginfi-deposit' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao depositar' };
    }
  };

  const withdraw = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    try {
      const tx = await buildMarginfiWithdrawTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendMarginfiTransaction(signedTx);
      if (result.success) {
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'marginfi-withdraw' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao resgatar' };
    }
  };

  return { balance, isLoading, deposit, withdraw, refetch: fetchBalance };
};

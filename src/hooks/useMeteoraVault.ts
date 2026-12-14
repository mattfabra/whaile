import { useState, useEffect, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import {
  buildMeteoraVaultDepositTx, buildMeteoraVaultWithdrawTx,
  getMeteoraVaultBalance, sendMeteoraVaultTransaction,
} from '@/services/solana/meteoraVaults';
import { uiT } from '@/lib/i18n/messages';

export const useMeteoraVault = () => {
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();

  const fetchBalance = useCallback(async () => {
    if (!address) { setBalance(0); return; }
    setIsLoading(true);
    try { setBalance(await getMeteoraVaultBalance(address)); }
    catch (e) { console.warn('[MeteoraVault] Balance fetch error:', e); setBalance(0); }
    finally { setIsLoading(false); }
  }, [address]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);
  useEffect(() => {
    const handler = () => setTimeout(fetchBalance, 3000);
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalance]);

  const deposit = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: uiT('toast.walletNotConnected') };
    try {
      const tx = await buildMeteoraVaultDepositTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendMeteoraVaultTransaction(signedTx);
      if (result.success) {
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address, asset: 'METEORA-VAULT-USDC',
            amount_usdc: amountUsdc, amount_usdy: amountUsdc,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[MeteoraVault] Failed to save:', e); }
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'meteora-vault-deposit' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || uiT('toast.depositError') };
    }
  };

  const withdraw = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: uiT('toast.walletNotConnected') };
    try {
      const tx = await buildMeteoraVaultWithdrawTx(new PublicKey(address), amountUsdc);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendMeteoraVaultTransaction(signedTx);
      if (result.success) {
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'meteora-vault-withdraw' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || uiT('toast.redeemError') };
    }
  };

  return { balance, isLoading, deposit, withdraw, refetch: fetchBalance };
};

import { useState, useEffect, useCallback } from 'react';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { supabase } from '@/integrations/supabase/client';
import {
  buildCentrifugeDepositTx, buildCentrifugeWithdrawTx,
  getCentrifugeBalance, sendCentrifugeTransaction,
} from '@/services/solana/centrifugeLending';

export const useCentrifugeLending = () => {
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();

  const fetchBalance = useCallback(async () => {
    if (!address) { setBalance(0); return; }
    setIsLoading(true);
    try { setBalance(await getCentrifugeBalance(address)); }
    catch (e) { console.warn('[Centrifuge] Balance error:', e); setBalance(0); }
    finally { setIsLoading(false); }
  }, [address]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);
  useEffect(() => {
    const handler = () => setTimeout(fetchBalance, 3000);
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalance]);

  const signTransaction = async (tx: VersionedTransaction) => {
    const provider = (window as any).solana;
    if (provider?.signTransaction) return await provider.signTransaction(tx);
    throw new Error('Carteira Solana não disponível');
  };

  const deposit = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    try {
      const tx = await buildCentrifugeDepositTx(new PublicKey(address), amountUsdc);
      const signed = await signTransaction(tx);
      const result = await sendCentrifugeTransaction(signed);
      if (result.success) {
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address, asset: 'CENTRIFUGE-USDC',
            amount_usdc: amountUsdc, amount_usdy: amountUsdc,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[Centrifuge] Save error:', e); }
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'centrifuge-deposit' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao depositar' };
    }
  };

  const withdraw = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    try {
      const tx = await buildCentrifugeWithdrawTx(new PublicKey(address), amountUsdc);
      const signed = await signTransaction(tx);
      const result = await sendCentrifugeTransaction(signed);
      if (result.success) {
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'centrifuge-withdraw' } }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao resgatar' };
    }
  };

  return { balance, isLoading, deposit, withdraw, refetch: fetchBalance };
};

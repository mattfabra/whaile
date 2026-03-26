/**
 * Hook: useMapleLending
 * 
 * Maple Finance integration via Jupiter swap USDC ↔ syrupUSDC.
 * syrupUSDC mint: FKobT5gZa8C7KBBkBDMRdBT4ixRraznBzFCvRDMYZmPe
 * Yield is embedded in the token (~6.5% a.a.)
 */
import { useState, useEffect, useCallback } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useJupiterSwap } from '@/hooks/useJupiterSwap';
import { supabase } from '@/integrations/supabase/client';

const SYRUP_USDC_MINT = 'FKobT5gZa8C7KBBkBDMRdBT4ixRraznBzFCvRDMYZmPe';
const HELIUS_RPC = import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=59e79288-cd15-4e42-8a08-4d38cfef6ed2';

export const useMapleLending = () => {
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();
  const jupiterSwap = useJupiterSwap();

  const fetchBalance = useCallback(async () => {
    if (!address) { setBalance(0); return; }
    setIsLoading(true);
    try {
      const connection = new Connection(HELIUS_RPC, 'confirmed');
      const wallet = new PublicKey(address);
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(wallet, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      });

      for (const account of tokenAccounts.value) {
        const info = account.account.data.parsed?.info;
        if (info?.mint === SYRUP_USDC_MINT) {
          setBalance(parseFloat(info.tokenAmount?.uiAmountString || '0'));
          setIsLoading(false);
          return;
        }
      }
      setBalance(0);
    } catch (e) {
      console.warn('[Maple] Balance fetch error:', e);
      setBalance(0);
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  useEffect(() => { fetchBalance(); }, [fetchBalance]);
  useEffect(() => {
    const handler = () => setTimeout(fetchBalance, 3000);
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalance]);

  /** Deposit: swap USDC → syrupUSDC via Jupiter */
  const deposit = async (amountUsdc: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    try {
      // Fetch quote USDC → syrupUSDC
      jupiterSwap.fetchQuote('USDC', 'syrupUSDC', amountUsdc);
      
      // Wait for quote to be ready (poll)
      await new Promise<void>((resolve, reject) => {
        let attempts = 0;
        const check = setInterval(() => {
          attempts++;
          if (jupiterSwap.quote) { clearInterval(check); resolve(); }
          if (jupiterSwap.quoteError) { clearInterval(check); reject(new Error(jupiterSwap.quoteError)); }
          if (attempts > 20) { clearInterval(check); reject(new Error('Tempo esgotado ao buscar cotação')); }
        }, 500);
      });

      const result = await jupiterSwap.executeSwap();

      if (result.success) {
        try {
          await supabase.from('rwa_investments' as any).insert({
            wallet_address: address,
            asset: 'MAPLE-SYRUPUSDC',
            amount_usdc: amountUsdc,
            amount_usdy: jupiterSwap.quote?.outputAmount || amountUsdc,
            tx_hash: result.txSignature || null,
          });
        } catch (e) { console.warn('[Maple] Save error:', e); }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'maple-deposit' },
        }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao depositar' };
    }
  };

  /** Withdraw: swap syrupUSDC → USDC via Jupiter */
  const withdraw = async (amountSyrup: number): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    try {
      jupiterSwap.fetchQuote('syrupUSDC', 'USDC', amountSyrup);

      await new Promise<void>((resolve, reject) => {
        let attempts = 0;
        const check = setInterval(() => {
          attempts++;
          if (jupiterSwap.quote) { clearInterval(check); resolve(); }
          if (jupiterSwap.quoteError) { clearInterval(check); reject(new Error(jupiterSwap.quoteError)); }
          if (attempts > 20) { clearInterval(check); reject(new Error('Tempo esgotado ao buscar cotação')); }
        }, 500);
      });

      const result = await jupiterSwap.executeSwap();

      if (result.success) {
        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'maple-withdraw' },
        }));
      }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Erro ao resgatar' };
    }
  };

  return { balance, isLoading, deposit, withdraw, refetch: fetchBalance };
};

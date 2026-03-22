import { useState, useEffect, useCallback } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

const USDY_MINT = 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6';
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export const useUSDYBalance = () => {
  const [balance, setBalance] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const { address } = useUnifiedWallet();

  const fetchBalance = useCallback(async () => {
    if (!address) {
      setBalance(0);
      return;
    }

    setIsLoading(true);
    try {
      const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
      const ownerPubkey = new PublicKey(address);
      const mintPubkey = new PublicKey(USDY_MINT);

      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(ownerPubkey, {
        mint: mintPubkey,
      });

      let total = 0;
      for (const account of tokenAccounts.value) {
        const parsed = account.account.data.parsed;
        total += parsed.info.tokenAmount.uiAmount || 0;
      }

      setBalance(total);
    } catch (error) {
      console.warn('[USDY] Failed to fetch balance:', error);
      setBalance(0);
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  // Listen for portfolio updates (after a swap)
  useEffect(() => {
    const handler = () => {
      setTimeout(fetchBalance, 3000); // delay to let chain confirm
    };
    window.addEventListener('portfolio-updated', handler);
    return () => window.removeEventListener('portfolio-updated', handler);
  }, [fetchBalance]);

  return { balance, isLoading, refetch: fetchBalance };
};

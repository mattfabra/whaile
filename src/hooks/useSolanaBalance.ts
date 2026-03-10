/**
 * useSolanaBalance — Real Solana balance fetching via RPC
 * 
 * Uses @solana/web3.js to fetch:
 * 1. Native SOL balance
 * 2. SPL token balances (via getTokenAccountsByOwner)
 * 
 * This is the SINGLE SOURCE OF TRUTH for Solana balances.
 */

import { useState, useEffect, useCallback } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { getActiveRpcUrl } from "@/config/network.config";

export interface SplToken {
  mint: string;
  symbol: string;
  name: string;
  balance: number;
  balanceFormatted: string;
  decimals: number;
  value: number;
  address: string;
}

export interface SolanaBalanceResult {
  solBalance: number;
  solBalanceFormatted: string;
  tokens: SplToken[];
  totalValue: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

// Known SPL token mints on mainnet
const KNOWN_SPL_TOKENS: Record<string, { symbol: string; name: string; decimals: number }> = {
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': { symbol: 'USDC', name: 'USD Coin', decimals: 6 },
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB': { symbol: 'USDT', name: 'Tether USD', decimals: 6 },
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So': { symbol: 'mSOL', name: 'Marinade SOL', decimals: 9 },
  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN': { symbol: 'JUP', name: 'Jupiter', decimals: 6 },
  'So11111111111111111111111111111111111111112': { symbol: 'wSOL', name: 'Wrapped SOL', decimals: 9 },
};

export function useSolanaBalance(address: string | null): SolanaBalanceResult {
  const [solBalance, setSolBalance] = useState(0);
  const [tokens, setTokens] = useState<SplToken[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchBalances = useCallback(async () => {
    if (!address) {
      setSolBalance(0);
      setTokens([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const connection = new Connection(getActiveRpcUrl(), 'confirmed');
      const pubkey = new PublicKey(address);

      // 1. Fetch native SOL balance
      const lamports = await connection.getBalance(pubkey);
      const sol = lamports / 1e9;
      setSolBalance(sol);
      console.log(`◎ [SolanaBalance] SOL: ${sol.toFixed(4)}`);

      // 2. Fetch SPL token accounts
      const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(pubkey, {
        programId: TOKEN_PROGRAM_ID,
      });

      const splTokens: SplToken[] = [];
      for (const { account } of tokenAccounts.value) {
        const parsed = account.data.parsed?.info;
        if (!parsed) continue;

        const mint = parsed.mint as string;
        const amount = parsed.tokenAmount;
        const balance = parseFloat(amount.uiAmountString || '0');

        if (balance <= 0.000001) continue; // Skip dust

        const known = KNOWN_SPL_TOKENS[mint];
        splTokens.push({
          mint,
          symbol: known?.symbol || mint.slice(0, 4) + '...',
          name: known?.name || 'Unknown Token',
          balance,
          balanceFormatted: balance.toFixed(amount.decimals > 4 ? 4 : amount.decimals),
          decimals: amount.decimals,
          value: 0, // Price fetching can be added later
          address: mint,
        });
      }

      setTokens(splTokens);
      setLastUpdated(new Date());
      console.log(`◎ [SolanaBalance] Found ${splTokens.length} SPL tokens`);
    } catch (err: any) {
      console.error('❌ [SolanaBalance] Error:', err);
      setError(err.message || 'Failed to fetch Solana balances');
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  // Fetch on mount and address change
  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!address) return;
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [address, fetchBalances]);

  // Listen for transaction events
  useEffect(() => {
    const handleTx = () => {
      setTimeout(fetchBalances, 2000);
    };
    window.addEventListener('transaction-complete', handleTx);
    window.addEventListener('swap-completed', handleTx);
    window.addEventListener('dex-swap-success', handleTx);
    return () => {
      window.removeEventListener('transaction-complete', handleTx);
      window.removeEventListener('swap-completed', handleTx);
      window.removeEventListener('dex-swap-success', handleTx);
    };
  }, [fetchBalances]);

  const totalValue = tokens.reduce((sum, t) => sum + t.value, 0);

  return {
    solBalance,
    solBalanceFormatted: solBalance.toFixed(4),
    tokens,
    totalValue,
    isLoading,
    error,
    lastUpdated,
    refresh: fetchBalances,
  };
}

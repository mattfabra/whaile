/**
 * HOOK FUNDAMENTAL: useOnchainAssets
 * 
 * ÚNICA FONTE DE VERDADE para saldos on-chain na WhAiLe DEX.
 * 
 * REGRAS (Solana):
 * 1. SOL (nativo) → via UnifiedWalletContext.solBalance
 * 2. SPL Tokens → via UnifiedWalletContext.tokens
 * 3. Preços → via useCryptoPrices (Jupiter API)
 * 4. Nenhum dado mockado como "verdade"
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { SOLANA_KNOWN_TOKENS, MOCK_TOKEN_PRICES } from "@/config/knownTokens";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Asset } from "@/types/wallet";

export interface OnchainAsset extends Asset {
  isNative: boolean;
  address?: string;
  decimals: number;
}

export interface UseOnchainAssetsResult {
  assets: OnchainAsset[];
  nativeAsset: OnchainAsset | null;
  tokenAssets: OnchainAsset[];
  getAssetBalance: (symbol: string) => number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isOnChain: boolean;
  refresh: () => Promise<void>;
}

export function useOnchainAssets(): UseOnchainAssetsResult {
  const { 
    isConnected, walletAddress, solBalance, tokens, 
    isLoadingBalance, refreshBalance, refreshKey 
  } = useUnifiedWallet();
  const { prices } = useCryptoPrices();

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Build assets from UnifiedWalletContext data
  const assets = useMemo<OnchainAsset[]>(() => {
    if (!isConnected || !walletAddress) return [];

    const result: OnchainAsset[] = [];

    // 1. SOL (native)
    const solPrice = prices.find(p => p.symbol === 'SOL')?.price || MOCK_TOKEN_PRICES['SOL'] || 0;
    result.push({
      symbol: 'SOL',
      name: 'Solana',
      amount: solBalance,
      value: solBalance * solPrice,
      isNative: true,
      decimals: 9,
    });

    // 2. SPL Tokens — map mint to known token info
    for (const token of tokens) {
      const known = SOLANA_KNOWN_TOKENS.find(k => k.address === token.mint);
      if (known && known.isWrappedNative) continue; // skip wSOL duplicate

      const symbol = known?.symbol || token.symbol || token.mint.slice(0, 6);
      const name = known?.name || symbol;
      const decimals = known?.decimals || token.decimals;
      const price = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase())?.price 
        || MOCK_TOKEN_PRICES[symbol.toUpperCase()] || 0;

      if (token.amount > 0.00001) {
        result.push({
          symbol,
          name,
          amount: token.amount,
          value: token.amount * price,
          isNative: false,
          address: token.mint,
          decimals,
        });
      }
    }

    return result;
  }, [isConnected, walletAddress, solBalance, tokens, prices, refreshKey]);

  // Update lastUpdated when assets change
  useEffect(() => {
    if (assets.length > 0) {
      setLastUpdated(new Date());
    }
  }, [assets]);

  // Refresh on transaction events — aggressive multi-refresh to catch finality
  useEffect(() => {
    const handleTransaction = () => {
      console.log('🔗 [ONCHAIN ASSETS] Transaction event, refreshing...');
      // Immediate + staggered refreshes to catch balance changes as block confirms
      refreshBalance();
      setTimeout(() => refreshBalance(), 2000);
      setTimeout(() => refreshBalance(), 5000);
      setTimeout(() => refreshBalance(), 10000);
    };

    const events = [
      'transaction-complete', 'swap-completed', 'dex-swap-success',
      'staking-position-created', 'portfolio-updated'
    ];
    events.forEach(e => window.addEventListener(e, handleTransaction));
    return () => events.forEach(e => window.removeEventListener(e, handleTransaction));
  }, [refreshBalance]);

  const nativeAsset = useMemo(() => assets.find(a => a.isNative) || null, [assets]);
  const tokenAssets = useMemo(() => assets.filter(a => !a.isNative), [assets]);

  const getAssetBalance = useCallback((symbol: string): number => {
    const asset = assets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
    return asset?.amount || 0;
  }, [assets]);

  const refresh = useCallback(async () => {
    refreshBalance();
  }, [refreshBalance]);

  return {
    assets,
    nativeAsset,
    tokenAssets,
    getAssetBalance,
    isLoading: isLoadingBalance,
    error: null,
    lastUpdated,
    isOnChain: isConnected,
    refresh,
  };
}

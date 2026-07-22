/**
 * HOOK FUNDAMENTAL: useOnchainAssets
 * 
 * ÚNICA FONTE DE VERDADE para saldos on-chain na WhAiLe DEX.
 */

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { SOLANA_KNOWN_TOKENS } from "@/config/knownTokens";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { resolveToken } from "@/services/solana/jupiterTokenCache";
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
  isRefreshing: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isOnChain: boolean;
  /**
   * True quando todos os assets com saldo > 0 têm preço real em `prices`
   * (i.e. sem depender de MOCK_TOKEN_PRICES). Componentes de exibição de
   * "quanto eu tenho" devem esperar `pricesReady === true` para evitar
   * mostrar um valor inflado que depois "cai" para o real.
   */
  pricesReady: boolean;
  balancesReady: boolean;
  refresh: () => Promise<void>;
}

export function useOnchainAssets(): UseOnchainAssetsResult {
  const { 
    isConnected, walletAddress, solBalance, tokens, 
    isLoadingBalance, refreshBalance, refreshKey, isBalanceReady
  } = useUnifiedWallet();
  const { prices } = useCryptoPrices();

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const prevTotalRef = useRef<number>(0);
  const retryCountRef = useRef(0);

  // Build assets from UnifiedWalletContext data
  const assets = useMemo<OnchainAsset[]>(() => {
    if (!isConnected || !walletAddress || !isBalanceReady) return [];

    const result: OnchainAsset[] = [];

    // 1. SOL (native) — only use real price; no mock fallback for displayed value
    const solPriceReal = prices.find(p => p.symbol === 'SOL')?.price;
    result.push({
      symbol: 'SOL',
      name: 'Solana',
      amount: solBalance,
      // Use 0 when real price isn't available yet so UI can show a skeleton
      // instead of an inflated mock-based value.
      value: solPriceReal ? solBalance * solPriceReal : 0,
      isNative: true,
      decimals: 9,
    });

    // 2. SPL Tokens — resolve via Jupiter cache + known tokens
    for (const token of tokens) {
      const known = SOLANA_KNOWN_TOKENS.find(k => k.address === token.mint);
      if (known && known.isWrappedNative) continue;
      // 🔒 Investment tokens (bSOL, jitoSOL, syrupUSDC, kUSDC, mSOL) NÃO entram
      // no Personal Portfolio como tokens. Eles aparecem apenas nas seções
      // de investimento (Staking, Renda Real, Lending). O valor entra no
      // Portfolio Value total via extraPositionsUsd no PortfolioSummary.
      if (known?.isInvestmentToken) continue;


      // Use token.symbol from context (already resolved via jupiterTokenCache)
      // Fall back to resolveToken for name
      const cached = resolveToken(token.mint);
      // Known mapping wins over Jupiter cache (so we can rename e.g. syrupUSDC → "Renda Fixa Americana")
      const symbol = known?.symbol || token.symbol || cached.symbol;
      const name = known?.name || (cached.name !== 'Unknown Token' ? cached.name : symbol);
      const decimals = known?.decimals || token.decimals;
      const realPrice = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase())?.price;

      if (token.amount > 0) {
        result.push({
          symbol,
          name,
          amount: token.amount,
          // No mock fallback here — display code decides how to render "loading"
          value: realPrice ? token.amount * realPrice : 0,
          isNative: false,
          address: token.mint,
          decimals,
        });
      }
    }

    return result;
  }, [isConnected, walletAddress, isBalanceReady, solBalance, tokens, prices, refreshKey]);

  // pricesReady: every asset with amount > 0 has a real price available
  const pricesReady = useMemo(() => {
    if (!isConnected) return true; // nothing to price
    if (!isBalanceReady) return false;
    const hasPricedBalance = solBalance > 0 || assets.some(asset => !asset.isNative && asset.amount > 0);
    if (!hasPricedBalance) return true;
    if (!Array.isArray(prices) || prices.length === 0) return false;
    const hasReal = (sym: string) =>
      prices.some(p => p.symbol.toUpperCase() === sym.toUpperCase());
    if (solBalance > 0 && !hasReal('SOL')) return false;
    for (const asset of assets) {
      if (asset.isNative) continue;
      if (asset.amount > 0 && !hasReal(asset.symbol)) return false;
    }
    return true;
  }, [isConnected, isBalanceReady, prices, solBalance, assets]);

  // Update lastUpdated when assets change
  useEffect(() => {
    if (assets.length > 0) {
      setLastUpdated(new Date());
    }
  }, [assets]);

  // Smart retry: after transaction events, check if balance actually changed
  const smartRefresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      retryCountRef.current = 0;
      prevTotalRef.current = assets.reduce((sum, a) => sum + a.amount, 0);

      // Initial refresh after 3s delay (wait for RPC indexing)
      await new Promise(r => setTimeout(r, 3000));
      await refreshBalance();

      // Check if balance changed, retry up to 3 times with increasing delay
      const delays = [5000, 5000, 8000];
      for (const delay of delays) {
        await new Promise(r => setTimeout(r, delay));
        const newTotal = assets.reduce((sum, a) => sum + a.amount, 0);
        if (Math.abs(newTotal - prevTotalRef.current) > 0.0001) {
          console.log('🔗 [ONCHAIN] Balance changed, refresh complete');
          break;
        }
        retryCountRef.current++;
        console.log(`🔗 [ONCHAIN] Balance unchanged, retry ${retryCountRef.current}/3...`);
        await refreshBalance();
      }
    } catch (err) {
      console.warn('[ONCHAIN] Smart refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [assets, refreshBalance]);

  // Refresh on transaction events
  useEffect(() => {
    const handleTransaction = () => {
      console.log('🔗 [ONCHAIN ASSETS] Transaction event, smart refreshing...');
      // Immediate refresh + smart retry
      refreshBalance();
      smartRefresh();
    };

    const events = [
      'transaction-complete', 'swap-completed', 'dex-swap-success',
      'staking-position-created', 'portfolio-updated'
    ];
    events.forEach(e => window.addEventListener(e, handleTransaction));
    return () => events.forEach(e => window.removeEventListener(e, handleTransaction));
  }, [refreshBalance, smartRefresh]);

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
    isLoading: isLoadingBalance || (isConnected && !isBalanceReady),
    isRefreshing,
    error: null,
    lastUpdated,
    isOnChain: isConnected,
    pricesReady,
    balancesReady: !isConnected || isBalanceReady,
    refresh,
  };
}

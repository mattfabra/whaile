/**
 * HOOK FUNDAMENTAL: useOnchainAssets
 * 
 * ÚNICA FONTE DE VERDADE para saldos on-chain na Whaile DEX.
 */

import { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { SOLANA_KNOWN_TOKENS } from "@/config/knownTokens";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { resolveToken, resolveTokenAsync, subscribeTokenCache, getTokenCacheVersion } from "@/services/solana/jupiterTokenCache";
import { Asset } from "@/types/wallet";
import { useMintPrices } from '@/hooks/useMintPrices';

export interface OnchainAsset extends Asset {
  isNative: boolean;
  address?: string;
  decimals: number;
  logoURI?: string;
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

export function useOnchainAssets(options: { mintPricing?: boolean; includeInvestmentTokens?: boolean } = {}): UseOnchainAssetsResult {
  const { 
    isConnected, walletAddress, solBalance, tokens, 
    isLoadingBalance, refreshBalance, refreshKey, isBalanceReady
  } = useUnifiedWallet();
  const { prices } = useCryptoPrices();
  const { getPriceByMint, version: priceVersion } = useMintPrices(options.mintPricing ? ['So11111111111111111111111111111111111111112', ...tokens.map(t => t.mint)] : []);

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshingRef = useRef(false);

  // Live refs so async retry loops always compare against the freshest
  // balance state instead of a stale closure snapshot.
  const solBalanceRef = useRef(solBalance);
  const tokensRef = useRef(tokens);
  useEffect(() => { solBalanceRef.current = solBalance; }, [solBalance]);
  useEffect(() => { tokensRef.current = tokens; }, [tokens]);

  // Re-renderiza quando o cache resolver metadados de um mint desconhecido
  // (Helius DAS em segundo plano), trocando "So111..." pelo símbolo real.
  const tokenCacheVersion = useSyncExternalStore(subscribeTokenCache, getTokenCacheVersion);

  // Dispara a resolução assíncrona de metadados para mints desconhecidos.
  useEffect(() => {
    for (const token of tokens) {
      const cached = resolveToken(token.mint);
      if (cached.name === 'Unknown Token') void resolveTokenAsync(token.mint);
    }
  }, [tokens]);

  // Build assets from UnifiedWalletContext data
  const assets = useMemo<OnchainAsset[]>(() => {
    if (!isConnected || !walletAddress || !isBalanceReady) return [];

    const result: OnchainAsset[] = [];

    // 1. SOL (native) — only use real price; no mock fallback for displayed value
    const solPriceReal = prices.find(p => p.symbol === 'SOL')?.price;
    const nativePrice = options.mintPricing ? getPriceByMint('So11111111111111111111111111111111111111112') : undefined;
    result.push({
      symbol: 'SOL',
      name: 'Solana',
      amount: solBalance,
      value: (nativePrice?.price || solPriceReal || 0) * solBalance,
      ...(options.mintPricing ? { address: 'So11111111111111111111111111111111111111112', priceUsd: nativePrice?.price || solPriceReal, marketChange24h: nativePrice?.change24h } : {}),
      isNative: true,
      decimals: 9,
    });

    // 2. SPL Tokens — resolve via Jupiter cache + known tokens
    for (const token of tokens) {
      const known = SOLANA_KNOWN_TOKENS.find(k => k.address === token.mint);
      if (known && known.isWrappedNative) continue;
      if (known?.isInvestmentToken && !options.includeInvestmentTokens) continue;

      const cached = resolveToken(token.mint);
      const symbol = known?.symbol || (cached.name !== 'Unknown Token' ? cached.symbol : token.symbol || cached.symbol);
      const name = known?.name || (cached.name !== 'Unknown Token' ? cached.name : symbol);
      const decimals = known?.decimals ?? token.decimals ?? cached.decimals;
      const realPrice = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase())?.price;
      const mintPrice = options.mintPricing ? getPriceByMint(token.mint) : undefined;
      // A familiar symbol on an unknown contract is not a pricing identity.
      const priceUsd = options.mintPricing ? (mintPrice?.price ?? (known ? realPrice : undefined)) : realPrice;

      if (token.amount > 0) {
        result.push({
          symbol,
          name,
          amount: token.amount,
          value: priceUsd ? token.amount * priceUsd : 0,
          ...(options.mintPricing ? { priceUsd, marketChange24h: mintPrice?.change24h } : {}),
          isNative: false,
          address: token.mint,
          decimals,
          logoURI: known?.logoUrl || cached.logoURI,
        });
      }
    }

    return result;
    // tokenCacheVersion: recalcula símbolos/nomes quando o cache resolve um mint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, walletAddress, isBalanceReady, solBalance, tokens, prices, tokenCacheVersion, options.mintPricing, options.includeInvestmentTokens, getPriceByMint, priceVersion]);

  // pricesReady: every asset with amount > 0 has a real price available
  const pricesReady = useMemo(() => {
    if (!isConnected) return true;
    if (!isBalanceReady) return false;
    const hasPricedBalance = solBalance > 0 || assets.some(asset => !asset.isNative && asset.amount > 0);
    if (!hasPricedBalance) return true;
    if (!Array.isArray(prices) || prices.length === 0) return false;
    const hasReal = (sym: string) =>
      prices.some(p => p.symbol.toUpperCase() === sym.toUpperCase());
    if (solBalance > 0 && !hasReal('SOL')) return false;
    for (const asset of assets) {
      if (asset.isNative) continue;
      if (asset.amount > 0 && !(options.mintPricing ? asset.priceUsd : hasReal(asset.symbol))) return false;
    }
    return true;
  }, [isConnected, isBalanceReady, prices, solBalance, assets, options.mintPricing]);

  useEffect(() => {
    if (assets.length > 0) setLastUpdated(new Date());
  }, [assets]);

  /**
   * Snapshot the on-chain state as a comparable fingerprint. The retry loop
   * uses this — not the memoized `assets` closure — so it always compares
   * fresh data straight from Context state (via refs).
   */
  const snapshotFingerprint = useCallback((): string => {
    const parts: string[] = [`sol:${solBalanceRef.current.toFixed(9)}`];
    for (const t of tokensRef.current) parts.push(`${t.mint}:${t.amount}`);
    return parts.sort().join('|');
  }, []);

  /**
   * Smart refresh after a transaction: immediate refresh + short-backoff
   * retries, stopping as soon as any balance actually changed compared to
   * the pre-op fingerprint. Guarded so bursts of events collapse into one
   * retry cycle (multiple hooks broadcasting the same completion).
   */
  const smartRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const baseline = snapshotFingerprint();
      // 0 800ms 2s 4s 7s (total ~14s worst case).
      const delays = [0, 800, 2000, 4000, 7000];
      for (let i = 0; i < delays.length; i++) {
        if (delays[i] > 0) await new Promise(r => setTimeout(r, delays[i]));
        try {
          await refreshBalance();
        } catch (e) {
          console.warn('[ONCHAIN] refresh iteration failed:', e);
        }
        const now = snapshotFingerprint();
        if (now !== baseline) {
          console.log(`🔗 [ONCHAIN] Balance change detected after ${i + 1} refresh(es)`);
          return;
        }
      }
      console.log('🔗 [ONCHAIN] Smart refresh finished without detecting change');
    } finally {
      refreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [refreshBalance, snapshotFingerprint]);

  // Refresh on transaction events
  useEffect(() => {
    const handleTransaction = () => {
      console.log('🔗 [ONCHAIN ASSETS] Transaction event → smart refresh');
      void smartRefresh();
    };
    const events = [
      'transaction-complete', 'swap-completed', 'dex-swap-success',
      'staking-position-created', 'portfolio-updated'
    ];
    events.forEach(e => window.addEventListener(e, handleTransaction));
    return () => events.forEach(e => window.removeEventListener(e, handleTransaction));
  }, [smartRefresh]);

  const nativeAsset = useMemo(() => assets.find(a => a.isNative) || null, [assets]);
  const tokenAssets = useMemo(() => assets.filter(a => !a.isNative), [assets]);

  const getAssetBalance = useCallback((symbol: string): number => {
    const s = symbol.toUpperCase();
    // BTC e WBTC são o mesmo contrato (Portal) na Solana.
    const aliases = s === 'BTC' || s === 'WBTC' ? ['BTC', 'WBTC'] : [s];
    const asset = assets.find(a => aliases.includes(a.symbol.toUpperCase()));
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

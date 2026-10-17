/**
 * Hook: useJupiterTokenList
 * 
 * Loads and caches the official Jupiter verified token list.
 * Sanitizes display names (removes "Wrapped" prefixes, wBTCBitcoin, etc.)
 * Pins priority tokens to the top.
 */

import { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
import { jupiterService, JupiterTokenInfo } from '@/services/solana/jupiterService';
import { getCachedTokens, loadJupiterTokenList, searchJupiterTokens, subscribeTokenCache, getTokenCacheVersion } from '@/services/solana/jupiterTokenCache';

export interface JupiterDisplayToken {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoURI?: string;
}

// Priority tokens pinned to top
export const PRIORITY_SYMBOLS = ['SOL', 'USDC', 'USDT', 'BTC', 'ETH', 'WXRP', 'HYPE', 'ZEC', 'JUP', 'BONK', 'RAY', 'PYTH', 'RNDR'];

// Display name overrides
const NAME_OVERRIDES: Record<string, string> = {
  'WBTC': 'Bitcoin',
  'wBTC': 'Bitcoin',
  'WETH': 'Ethereum',
  'wETH': 'Ethereum',
};

// Symbol display overrides
const SYMBOL_DISPLAY: Record<string, string> = {
  'WBTC': 'BTC',
  'WETH': 'ETH',
};

function sanitizeName(name: string, symbol: string): string {
  // Check overrides first
  const upper = symbol.toUpperCase();
  if (NAME_OVERRIDES[symbol] || NAME_OVERRIDES[upper]) {
    return NAME_OVERRIDES[symbol] || NAME_OVERRIDES[upper];
  }
  
  // Remove "Wrapped " prefix
  let clean = name.replace(/^Wrapped\s+/i, '');
  // Remove "(Wormhole)" or "(Portal)" suffixes
  clean = clean.replace(/\s*\(Wormhole\)/i, '');
  clean = clean.replace(/\s*\(Portal\)/i, '');
  clean = clean.replace(/\s*\(Sollet\)/i, '');
  
  return clean;
}

// In-memory cache
let cachedTokens: JupiterDisplayToken[] | null = null;
let cachePromise: Promise<JupiterDisplayToken[]> | null = null;

async function loadTokens(): Promise<JupiterDisplayToken[]> {
  if (cachedTokens) return cachedTokens;
  if (cachePromise) return cachePromise;

  cachePromise = jupiterService.loadTokenList().then((tokens) => {
    const mapped: JupiterDisplayToken[] = tokens.map((t) => ({
      symbol: SYMBOL_DISPLAY[t.symbol.toUpperCase()] || SYMBOL_DISPLAY[t.symbol] || t.symbol,
      name: sanitizeName(t.name, t.symbol),
      address: t.address,
      decimals: t.decimals,
      logoURI: t.logoURI,
    }));
    cachedTokens = mapped;
    cachePromise = null;
    return mapped;
  }).catch((err) => {
    console.error('[JupiterTokenList] Failed to load:', err);
    cachePromise = null;
    // Return fallback-based tokens even on error
    return [];
  });

  return cachePromise;
}

const MAX_DISPLAY = 20;
const DEFAULT_DISPLAY = 20;

export const useJupiterTokenList = (search: string = '', excludeSymbols: string[] = []) => {
  const version = useSyncExternalStore(subscribeTokenCache, getTokenCacheVersion);
  const [searchResults, setSearchResults] = useState<JupiterDisplayToken[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [allTokens, setAllTokens] = useState<JupiterDisplayToken[]>(cachedTokens || []);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(!!cachedTokens);

  useEffect(() => {
    if (!hasLoaded) return;
    setAllTokens(getCachedTokens().map(t => ({ ...t, name: sanitizeName(t.name, t.symbol) })));
  }, [version, hasLoaded]);
  useEffect(() => {
    if (!search.trim()) { setSearchResults([]); setIsSearching(false); return; }
    let cancelled = false;
    setIsSearching(true);
    void searchJupiterTokens(search).then(results => {
      if (!cancelled) { setSearchResults(results); setIsSearching(false); }
    });
    return () => { cancelled = true; };
  }, [search]);

  // Lazy load: only call this when dropdown opens
  const ensureLoaded = useCallback(() => {
    if (hasLoaded || isLoading) return;
    if (cachedTokens) {
      setAllTokens(cachedTokens);
      setHasLoaded(true);
      return;
    }
    setIsLoading(true);
    void loadJupiterTokenList();
    void Promise.all(PRIORITY_SYMBOLS.map(symbol => searchJupiterTokens(symbol)));
    loadTokens().then((tokens) => {
      setAllTokens(tokens);
      setHasLoaded(true);
      setIsLoading(false);
    });
  }, [hasLoaded, isLoading]);

  const filteredTokens = useMemo(() => {
    const excludeSet = new Set(excludeSymbols.map(s => s.toUpperCase()));
    const lowerSearch = search.toLowerCase();

    // Filter
    const merged = new Map([...searchResults, ...allTokens].map(t => [t.address, t]));
    let filtered = Array.from(merged.values()).filter((t) => {
      if (excludeSet.has(t.symbol.toUpperCase())) return false;
      if (!lowerSearch) return true;
      return (
        t.symbol.toLowerCase().includes(lowerSearch) ||
        t.name.toLowerCase().includes(lowerSearch) || t.address === search.trim()
      );
    });

    // Sort: priority tokens first
    const prioritySet = new Set(PRIORITY_SYMBOLS);
    filtered.sort((a, b) => {
      const aP = prioritySet.has(a.symbol.toUpperCase());
      const bP = prioritySet.has(b.symbol.toUpperCase());
      if (aP && !bP) return -1;
      if (!aP && bP) return 1;
      if (aP && bP) {
        return PRIORITY_SYMBOLS.indexOf(a.symbol.toUpperCase()) - PRIORITY_SYMBOLS.indexOf(b.symbol.toUpperCase());
      }
      return 0;
    });

    // Limit results: 10 default, 20 when searching
    const limit = lowerSearch ? MAX_DISPLAY : DEFAULT_DISPLAY;
    return filtered.slice(0, limit);
  }, [allTokens, searchResults, search, excludeSymbols]);

  const getTokenBySymbol = useCallback((symbol: string): JupiterDisplayToken | undefined => {
    return allTokens.find(t => t.symbol.toUpperCase() === symbol.toUpperCase());
  }, [allTokens]);

  return { tokens: filteredTokens, isLoading: isLoading || isSearching, getTokenBySymbol, ensureLoaded };
};

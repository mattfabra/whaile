/**
 * Hook: useJupiterTokenList
 * 
 * Loads and caches the official Jupiter verified token list.
 * Sanitizes display names (removes "Wrapped" prefixes, wBTCBitcoin, etc.)
 * Pins priority tokens to the top.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { jupiterService, JupiterTokenInfo } from '@/services/solana/jupiterService';

export interface JupiterDisplayToken {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoURI?: string;
}

// Priority tokens pinned to top
const PRIORITY_SYMBOLS = ['SOL', 'USDC', 'USDT', 'BTC', 'ETH', 'XRP', 'ONDO', 'LINK', 'AVAX', 'AAVE', 'UNI', 'XMR', 'WNEAR', 'HYPE', 'ZEC', 'SUI', 'TRX', 'ENA', 'JUP', 'BONK', 'RAY', 'JTO', 'PYTH', 'WIF', 'RENDER', 'TRUMP', 'PENGU'];

// Display name overrides
const NAME_OVERRIDES: Record<string, string> = {
  'WBTC': 'Bitcoin',
  'wBTC': 'Bitcoin',
  'WETH': 'Ethereum',
  'wETH': 'Ethereum',
  'WXRP': 'XRP',
  'XRP': 'XRP',
  'ONDO': 'Ondo',
  'LINK': 'Chainlink',
  'AVAX': 'Avalanche',
  'AAVE': 'Aave',
  'UNI': 'Uniswap',
  'XMR': 'Monero',
  'HYPE': 'Hyperliquid',
  'WNEAR': 'NEAR Protocol',
  'TRX': 'TRON',
  'SUI': 'Sui',
  'ENA': 'Ethena',
  'RENDER': 'Render',
};

// Symbol display overrides
const SYMBOL_DISPLAY: Record<string, string> = {
  'WBTC': 'BTC',
  'WETH': 'ETH',
  'WXRP': 'XRP',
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

const MAX_DISPLAY = 200;
const DEFAULT_DISPLAY = 40;

export const useJupiterTokenList = (search: string = '', excludeSymbols: string[] = []) => {
  const [allTokens, setAllTokens] = useState<JupiterDisplayToken[]>(cachedTokens || []);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(!!cachedTokens);

  // Lazy load: only call this when dropdown opens
  const ensureLoaded = useCallback(() => {
    if (hasLoaded || isLoading) return;
    if (cachedTokens) {
      setAllTokens(cachedTokens);
      setHasLoaded(true);
      return;
    }
    setIsLoading(true);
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
    let filtered = allTokens.filter((t) => {
      if (excludeSet.has(t.symbol.toUpperCase())) return false;
      if (!lowerSearch) return true;
      return (
        t.symbol.toLowerCase().includes(lowerSearch) ||
        t.name.toLowerCase().includes(lowerSearch) ||
        t.address === search.trim() ||
        (lowerSearch === 'wxrp' && t.symbol.toUpperCase() === 'XRP')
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
  }, [allTokens, search, excludeSymbols]);

  const getTokenBySymbol = useCallback((symbol: string): JupiterDisplayToken | undefined => {
    return allTokens.find(t => t.symbol.toUpperCase() === symbol.toUpperCase());
  }, [allTokens]);

  return { tokens: filteredTokens, isLoading, getTokenBySymbol, ensureLoaded };
};

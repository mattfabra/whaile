/**
 * Hook: useJupiterTokenList
 * 
 * Carrega a lista oficial de tokens verificados do Jupiter.
 * Cache em memória — carrega uma única vez e reutiliza.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { jupiterService, JupiterTokenInfo } from '@/services/solana/jupiterService';

// Display name overrides — nunca mostrar "wrapped" ou "w" ao usuário
const DISPLAY_NAME_MAP: Record<string, string> = {
  'Wrapped SOL': 'Solana',
  'wBTC': 'Bitcoin',
  'WBTC': 'Bitcoin',
  'Wrapped BTC (Sollet)': 'Bitcoin',
  'Wrapped Bitcoin (Sollet)': 'Bitcoin',
  'Bitcoin (Portal)': 'Bitcoin',
  'wETH': 'Ethereum',
  'WETH': 'Ethereum',
  'Wrapped Ether': 'Ethereum',
  'Ether (Portal)': 'Ethereum',
  'Wrapped Ethereum (Sollet)': 'Ethereum',
};

// Symbol display overrides
const SYMBOL_DISPLAY_MAP: Record<string, string> = {
  'WBTC': 'BTC',
  'WETH': 'ETH',
};

// Tokens prioritários no topo da lista
const PRIORITY_SYMBOLS = ['SOL', 'USDT', 'USDC', 'WBTC', 'WETH'];
const PRIORITY_MINTS = new Set([
  'So11111111111111111111111111111111111111112',       // SOL
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',   // USDT
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',   // USDC
  '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',   // WBTC (Portal)
  '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',   // WETH (Wormhole)
]);

export interface JupiterTokenDisplay {
  symbol: string;       // Symbol original (para lógica interna)
  displaySymbol: string; // Symbol exibido ao usuário
  name: string;         // Nome exibido ao usuário (sem "wrapped")
  image?: string;       // logoURI do Jupiter
  address: string;      // mint address (interno, não exibir)
  decimals: number;
  isPriority: boolean;
}

// Cache global em memória
let cachedTokens: JupiterTokenDisplay[] | null = null;
let loadingPromise: Promise<JupiterTokenDisplay[]> | null = null;

function getDisplayName(token: JupiterTokenInfo): string {
  // Check exact name match
  if (DISPLAY_NAME_MAP[token.name]) return DISPLAY_NAME_MAP[token.name];
  // Check symbol-based override
  if (DISPLAY_NAME_MAP[token.symbol.toUpperCase()]) return DISPLAY_NAME_MAP[token.symbol.toUpperCase()];
  // Remove "Wrapped" prefix generically
  if (token.name.startsWith('Wrapped ')) {
    return token.name.replace('Wrapped ', '');
  }
  return token.name;
}

function getDisplaySymbol(symbol: string): string {
  return SYMBOL_DISPLAY_MAP[symbol.toUpperCase()] || symbol;
}

async function loadTokens(): Promise<JupiterTokenDisplay[]> {
  const rawTokens = await jupiterService.loadTokenList();
  
  const mapped: JupiterTokenDisplay[] = rawTokens.map(t => ({
    symbol: t.symbol,
    displaySymbol: getDisplaySymbol(t.symbol),
    name: getDisplayName(t),
    image: t.logoURI,
    address: t.address,
    decimals: t.decimals,
    isPriority: PRIORITY_MINTS.has(t.address),
  }));

  // Sort: priority first, then alphabetical
  mapped.sort((a, b) => {
    if (a.isPriority && !b.isPriority) return -1;
    if (!a.isPriority && b.isPriority) return 1;
    if (a.isPriority && b.isPriority) {
      // Sort priority tokens in PRIORITY order
      const aIdx = Array.from(PRIORITY_MINTS).indexOf(a.address);
      const bIdx = Array.from(PRIORITY_MINTS).indexOf(b.address);
      return aIdx - bIdx;
    }
    return a.name.localeCompare(b.name);
  });

  return mapped;
}

export const useJupiterTokenList = () => {
  const [tokens, setTokens] = useState<JupiterTokenDisplay[]>(cachedTokens || []);
  const [isLoading, setIsLoading] = useState(!cachedTokens);

  useEffect(() => {
    if (cachedTokens) {
      setTokens(cachedTokens);
      setIsLoading(false);
      return;
    }

    if (!loadingPromise) {
      loadingPromise = loadTokens();
    }

    loadingPromise.then(result => {
      cachedTokens = result;
      setTokens(result);
      setIsLoading(false);
    }).catch(err => {
      console.error('[JupiterTokenList] Failed to load:', err);
      setIsLoading(false);
    });
  }, []);

  const filterTokens = useCallback((search: string, excludeSymbols: string[] = []): JupiterTokenDisplay[] => {
    const excludeSet = new Set(excludeSymbols.map(s => s.toUpperCase()));
    const q = search.toLowerCase();
    
    return tokens.filter(t => {
      if (excludeSet.has(t.symbol.toUpperCase()) || excludeSet.has(t.displaySymbol.toUpperCase())) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.displaySymbol.toLowerCase().includes(q)
      );
    });
  }, [tokens]);

  return { tokens, isLoading, filterTokens };
};

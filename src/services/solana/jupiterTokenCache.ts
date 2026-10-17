/**
 * Jupiter Token Cache — resolves mint addresses to symbol/name/decimals/logo.
 *
 * Fontes, em ordem:
 * 1. Cache em memória + localStorage (persistente entre sessões)
 * 2. API atual da Jupiter (tokens.jup.ag / lite-api) — lista verificada
 * 3. Helius DAS (getAsset) via solana-rpc-proxy — qualquer mint desconhecido
 *
 * Tokens resolvidos são registrados no jupiterService (symbol → mint) para
 * que o swap aceite qualquer moeda resolvida, não só as pré-cadastradas.
 */

import { getSolanaRpcUrl } from './rpc';
import { registerTokenMint } from './jupiterService';
import { XSTOCKS } from '@/config/xstocks';

export interface CachedTokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

const tokenMap = new Map<string, CachedTokenInfo>();
let isLoading = false;
let isLoaded = false;

// ---- Reatividade: hooks/components se inscrevem para re-renderizar quando
// um mint desconhecido é resolvido em segundo plano.
let cacheVersion = 0;
const listeners = new Set<() => void>();

export function subscribeTokenCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTokenCacheVersion(): number {
  return cacheVersion;
}

function notifyCacheUpdate(): void {
  cacheVersion += 1;
  listeners.forEach((fn) => {
    try { fn(); } catch { /* listener quebrado não derruba os demais */ }
  });
}

// ---- Persistência em localStorage (metadados resolvidos via DAS/Jupiter)
const LS_KEY = 'whaile_token_meta_v1';
const LS_MAX_ENTRIES = 500;

function readPersisted(): void {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const entries: Record<string, CachedTokenInfo> = JSON.parse(raw);
    for (const [mint, info] of Object.entries(entries)) {
      if (info?.symbol && !tokenMap.has(mint)) tokenMap.set(mint, info);
    }
  } catch { /* storage corrompido/indisponível: segue só em memória */ }
}

function persistToken(mint: string, info: CachedTokenInfo): void {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const entries: Record<string, CachedTokenInfo> = raw ? JSON.parse(raw) : {};
    entries[mint] = info;
    const keys = Object.keys(entries);
    if (keys.length > LS_MAX_ENTRIES) {
      // Remove os mais antigos (início do objeto) para não crescer sem fim.
      for (const k of keys.slice(0, keys.length - LS_MAX_ENTRIES)) delete entries[k];
    }
    localStorage.setItem(LS_KEY, JSON.stringify(entries));
  } catch { /* quota excedida: cache em memória já cobre a sessão */ }
}

// Hardcoded fallbacks for instant resolution before fetch completes
const HARDCODED: Record<string, CachedTokenInfo> = {
  'So11111111111111111111111111111111111111112': { symbol: 'SOL', name: 'Solana', decimals: 9 },
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v': { symbol: 'USDC', name: 'USD Coin', decimals: 6 },
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB': { symbol: 'USDT', name: 'Tether USD', decimals: 6 },
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So': { symbol: 'mSOL', name: 'Marinade Staked SOL', decimals: 9 },
  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN': { symbol: 'JUP', name: 'Jupiter', decimals: 6 },
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263': { symbol: 'BONK', name: 'Bonk', decimals: 5 },
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R': { symbol: 'RAY', name: 'Raydium', decimals: 6 },
  'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3': { symbol: 'PYTH', name: 'Pyth Network', decimals: 6 },
  '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh': { symbol: 'BTC', name: 'Bitcoin', decimals: 8 },
  '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs': { symbol: 'ETH', name: 'Ethereum', decimals: 8 },
  'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof': { symbol: 'RNDR', name: 'Render', decimals: 8 },
  'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6': { symbol: 'USDY', name: 'Ondo US Dollar Yield', decimals: 6 },
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn': { symbol: 'jitoSOL', name: 'Jito Staked SOL', decimals: 9 },
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1': { symbol: 'bSOL', name: 'BlazeStake Staked SOL', decimals: 9 },
};

// Seed hardcoded into map immediately
for (const [mint, info] of Object.entries(HARDCODED)) {
  tokenMap.set(mint, info);
}
readPersisted();

export function getCachedTokens(): Array<CachedTokenInfo & { address: string }> {
  return Array.from(tokenMap, ([address, info]) => ({ ...info, address }));
}

function cacheJupiterTokens(list: any[]): Array<CachedTokenInfo & { address: string }> {
  const result: Array<CachedTokenInfo & { address: string }> = [];
  for (const t of list) {
    const address = t.address || t.id || t.mint;
    if (!address || !t.symbol || !Number.isInteger(t.decimals)) continue;
    const existing = tokenMap.get(address);
    const xstock = XSTOCKS.find(stock => stock.mint === address);
    const info = {
      symbol: xstock?.symbol || HARDCODED[address]?.symbol || t.symbol,
      name: xstock?.name || HARDCODED[address]?.name || t.name || t.symbol,
      decimals: t.decimals,
      logoURI: xstock?.logoURI || t.logoURI || t.icon || existing?.logoURI,
    };
    tokenMap.set(address, info);
    registerTokenMint(info.symbol, address);
    result.push({ ...info, address });
  }
  if (result.length) notifyCacheUpdate();
  return result;
}

const pendingSearches = new Map<string, Promise<Array<CachedTokenInfo & { address: string }>>>();
const searchCache = new Map<string, Array<CachedTokenInfo & { address: string }>>();
export async function searchJupiterTokens(query: string): Promise<Array<CachedTokenInfo & { address: string }>> {
  const key = query.trim();
  if (!key) return [];
  const cached = searchCache.get(key);
  if (cached) return cached;
  const pending = pendingSearches.get(key);
  if (pending) return pending;
  const request = (async () => {
    try {
      const response = await fetch(`https://lite-api.jup.ag/tokens/v2/search?query=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) return [];
      const data = await response.json();
      if (!Array.isArray(data)) return [];
      const tokens = cacheJupiterTokens(data);
      tokens.forEach(token => persistToken(token.address, token));
      searchCache.set(key, tokens);
      return tokens;
    } catch { return []; }
    finally { pendingSearches.delete(key); }
  })();
  pendingSearches.set(key, request);
  return request;
}

const TOKEN_LIST_URLS = [
  'https://lite-api.jup.ag/tokens/v2/tag?query=verified',
  'https://tokens.jup.ag/tokens?tags=verified',
  'https://token.jup.ag/strict',
];

/**
 * Fetch and cache the full Jupiter verified token list.
 * Called once on app init; non-blocking.
 */
export async function loadJupiterTokenList(): Promise<void> {
  if (isLoaded || isLoading) return;
  isLoading = true;
  try {
    for (const url of TOKEN_LIST_URLS) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list: Array<{ address?: string; id?: string; mint?: string; symbol: string; name: string; decimals: number; logoURI?: string; icon?: string }> = await res.json();
        if (!Array.isArray(list) || list.length === 0) throw new Error('Lista vazia');
        cacheJupiterTokens(list);
        isLoaded = true;
        return;
      } catch (err: any) {
        console.warn(`[JupiterCache] ${url} falhou: ${err.message}`);
      }
    }
  } finally {
    isLoading = false;
  }
}

// ---- Resolução assíncrona via Helius DAS (getAsset) para mints desconhecidos
const pendingResolutions = new Map<string, Promise<CachedTokenInfo | null>>();
const failedResolutions = new Set<string>();

async function fetchAssetFromHelius(mint: string): Promise<CachedTokenInfo | null> {
  const res = await fetch(getSolanaRpcUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: `das-${mint.slice(0, 8)}`,
      method: 'getAsset',
      params: { id: mint },
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const asset = data?.result;
  if (!asset) return null;

  const metadata = asset?.content?.metadata;
  const symbol: string | undefined = asset?.token_info?.symbol?.trim() || metadata?.symbol?.trim() || undefined;
  const name: string | undefined = metadata?.name?.trim() || undefined;
  const decimals: number | undefined = asset?.token_info?.decimals;
  const logoURI: string | undefined =
    asset?.content?.links?.image || asset?.content?.files?.[0]?.uri || undefined;

  if (!symbol && !name) return null;
  return {
    symbol: symbol || (name ? name.slice(0, 10).toUpperCase() : `${mint.slice(0, 4)}...`),
    name: name || symbol || 'Unknown Token',
    decimals: Number.isFinite(decimals) ? Number(decimals) : 9,
    logoURI,
  };
}

/**
 * Resolve um mint desconhecido de forma assíncrona.
 * Cache/localStorage → Helius DAS. Persiste o resultado e notifica
 * os inscritos (listas de ativos, seletor de swap) para re-renderizar.
 */
export function resolveTokenAsync(mint: string): Promise<CachedTokenInfo | null> {
  const cached = tokenMap.get(mint);
  if (cached && cached.name !== 'Unknown Token') return Promise.resolve(cached);
  if (failedResolutions.has(mint)) return Promise.resolve(null);

  const pending = pendingResolutions.get(mint);
  if (pending) return pending;

  const promise = (async () => {
    try {
      const matches = await searchJupiterTokens(mint);
      const exact = matches.find(token => token.address === mint);
      if (exact) return exact;
      const info = await fetchAssetFromHelius(mint);
      if (!info) {
        failedResolutions.add(mint);
        return null;
      }
      tokenMap.set(mint, info);
      persistToken(mint, info);
      registerTokenMint(info.symbol, mint);
      notifyCacheUpdate();
      return info;
    } catch (err: any) {
      console.warn(`[JupiterCache] DAS getAsset falhou para ${mint.slice(0, 8)}…: ${err.message}`);
      // Não marca como falha permanente: erro de rede pode ser temporário.
      return null;
    } finally {
      pendingResolutions.delete(mint);
    }
  })();

  pendingResolutions.set(mint, promise);
  return promise;
}

/**
 * Resolve a mint address to token info.
 * Returns hardcoded/cached data or a truncated fallback.
 */
export function resolveToken(mint: string): CachedTokenInfo {
  const cached = tokenMap.get(mint);
  if (cached) return cached;
  return {
    symbol: `${mint.slice(0, 4)}...`,
    name: 'Unknown Token',
    decimals: 9,
  };
}

/**
 * Check if cache has a specific mint
 */
export function hasToken(mint: string): boolean {
  return tokenMap.has(mint);
}

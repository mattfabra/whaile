/**
 * Jupiter Token Cache — resolves mint addresses to symbol/name/decimals
 * Fetches from Jupiter strict list and caches in memory.
 */

export interface CachedTokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

const tokenMap = new Map<string, CachedTokenInfo>();
let isLoading = false;
let isLoaded = false;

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
  '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh': { symbol: 'WBTC', name: 'Bitcoin (Wrapped)', decimals: 8 },
  '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs': { symbol: 'WETH', name: 'Ethereum (Wrapped)', decimals: 8 },
  'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof': { symbol: 'RNDR', name: 'Render', decimals: 8 },
  'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6': { symbol: 'USDY', name: 'Ondo US Dollar Yield', decimals: 6 },
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn': { symbol: 'jitoSOL', name: 'Jito Staked SOL', decimals: 9 },
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1': { symbol: 'bSOL', name: 'BlazeStake Staked SOL', decimals: 9 },
};

// Seed hardcoded into map immediately
for (const [mint, info] of Object.entries(HARDCODED)) {
  tokenMap.set(mint, info);
}

/**
 * Fetch and cache the full Jupiter strict token list.
 * Called once on app init; non-blocking.
 */
export async function loadJupiterTokenList(): Promise<void> {
  if (isLoaded || isLoading) return;
  isLoading = true;
  try {
    const res = await fetch('https://token.jup.ag/strict', { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list: Array<{ address: string; symbol: string; name: string; decimals: number; logoURI?: string }> = await res.json();
    for (const t of list) {
      if (!tokenMap.has(t.address)) {
        tokenMap.set(t.address, {
          symbol: t.symbol,
          name: t.name,
          decimals: t.decimals,
          logoURI: t.logoURI,
        });
      }
    }
    isLoaded = true;
    console.log(`✅ [JupiterCache] Loaded ${list.length} tokens`);
  } catch (err: any) {
    console.warn(`[JupiterCache] Failed to load: ${err.message}`);
  } finally {
    isLoading = false;
  }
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

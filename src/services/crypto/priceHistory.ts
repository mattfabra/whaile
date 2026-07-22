// Historical price fetcher for portfolio chart.
// Fetches daily USD prices for the last N days from CoinGecko for supported tokens.
// Unsupported tokens (e.g., xStocks) fall back to a flat series at their current price.

const COINGECKO_API_URL = "https://api.coingecko.com/api/v3";

// Symbol → CoinGecko id
const CG_IDS: Record<string, string> = {
  SOL: "solana",
  BTC: "bitcoin",
  ETH: "ethereum",
  USDC: "usd-coin",
  USDT: "tether",
  BSOL: "blazestake-staked-sol",
  JITOSOL: "jito-staked-sol",
  USDY: "ondo-us-dollar-yield",
  PAXG: "pax-gold",
};

type Series = number[]; // length = days + 1 (oldest → today)

interface CacheEntry {
  ts: number;
  series: Series;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

async function fetchOneSeries(cgId: string, days: number): Promise<Series | null> {
  const cacheKey = `${cgId}-${days}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.series;

  try {
    const url = `${COINGECKO_API_URL}/coins/${cgId}/market_chart?vs_currency=usd&days=${days}&interval=daily`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const prices: [number, number][] = json?.prices ?? [];
    if (!prices.length) return null;
    // Take last (days + 1) points, one per day
    const series = prices.slice(-(days + 1)).map(([, p]) => Number(p));
    cache.set(cacheKey, { ts: Date.now(), series });
    return series;
  } catch (e) {
    console.warn(`[priceHistory] failed for ${cgId}:`, e);
    return null;
  }
}

/**
 * Fetch historical daily USD price series for the last `days` days (inclusive of today).
 * Returns a map from symbol → series (length days+1). Missing symbols get a flat
 * series at their current price (fallback).
 */
export async function fetchHistoricalPrices(
  holdings: { symbol: string; currentPrice: number }[],
  days = 6,
): Promise<Record<string, Series>> {
  const result: Record<string, Series> = {};
  await Promise.all(
    holdings.map(async ({ symbol, currentPrice }) => {
      const cgId = CG_IDS[symbol.toUpperCase()];
      let series: Series | null = null;
      if (cgId) series = await fetchOneSeries(cgId, days);
      if (!series || series.length < 2) {
        series = Array.from({ length: days + 1 }, () => currentPrice);
      }
      result[symbol] = series;
    }),
  );
  return result;
}

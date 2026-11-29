/**
 * xstockPriceCache — Cache leve de preço USD (1 xStock USDC) via Jupiter.
 * Usado para popular useCryptoPrices com cotações das ações tokenizadas
 * (AAPLx, TSLAx, ...) que o CoinGecko não cobre.
 */
import { jupiterService } from '@/services/solana/jupiterService';

type CacheEntry = { price: number; ts: number };
const TTL_MS = 60_000;
const MAX_STALE_MS = 5 * 60_000;
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<number>>();

async function fetchPrice(symbol: string): Promise<number> {
  try {
    const quote = await jupiterService.getQuote(symbol, 'USDC', 1, 100, {
      restrictIntermediateTokens: true,
      maxAccounts: 32,
    });
    const out = Number(quote?.outputAmount || 0);
    if (out > 0) return out;
  } catch (e) {
    console.warn(`[xstockPriceCache] fetch ${symbol}→USDC falhou:`, (e as any)?.message);
  }
  return 0;
}

export async function getXStockUsdPrice(symbol: string): Promise<number> {
  const key = symbol.toUpperCase();
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.ts < TTL_MS) return hit.price;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = fetchPrice(symbol).then((price) => {
    if (Number.isFinite(price) && price > 0) cache.set(key, { price, ts: Date.now() });
    inflight.delete(key);
    // A failed poll must not replace a recently observed quote with zero.
    return price > 0 ? price : hit && Date.now() - hit.ts < MAX_STALE_MS ? hit.price : 0;
  });
  inflight.set(key, p);
  return p;
}

export function peekXStockUsdPrice(symbol: string): number | undefined {
  return cache.get(symbol.toUpperCase())?.price;
}

/** Returns the set of xStock symbols that have a known price > 0 (tradable via Jupiter). */
export function getTradableXStockSymbols(): Set<string> {
  const out = new Set<string>();
  for (const [sym, entry] of cache.entries()) {
    if (entry.price > 0) out.add(sym);
  }
  return out;
}

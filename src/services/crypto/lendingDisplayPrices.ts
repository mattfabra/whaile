import { priceStore } from './price/priceStore';
import { getMintPriceEntries, requestMintPrices } from '@/services/solana/mintPriceCache';

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const CACHE_TTL = 15 * 60_000;
type ObservedPrice = { symbol: string; price: number; lastUpdated: string };
const valid = (price: number | undefined): price is number =>
  typeof price === 'number' && Number.isFinite(price) && price > 0;

/** Display-only resilience. No signing, amounts or transaction instructions. */
export function createLendingDisplayPriceReader(deps: {
  cached: () => ObservedPrice[];
  requestSol: () => Promise<void>;
  now?: () => number;
}) {
  let lastSol: { price: number; at: number } | undefined;
  const now = deps.now ?? Date.now;
  const readCachedSol = () => {
    const row = deps.cached().filter(p => p.symbol.toUpperCase() === 'SOL' && valid(p.price))
      .filter(p => Number.isFinite(Date.parse(p.lastUpdated)) && now() - Date.parse(p.lastUpdated) >= 0 && now() - Date.parse(p.lastUpdated) < CACHE_TTL)
      .sort((a, b) => Date.parse(b.lastUpdated) - Date.parse(a.lastUpdated))[0];
    if (row && (!lastSol || Date.parse(row.lastUpdated) > lastSol.at)) {
      lastSol = { price: row.price, at: Date.parse(row.lastUpdated) };
    }
    return lastSol && now() - lastSol.at < CACHE_TTL ? lastSol.price : undefined;
  };
  return async (primary: () => Promise<Record<string, number>>) => {
    let prices: Record<string, number> = {};
    try { prices = await primary(); } catch { /* use observed prices below */ }
    let sol = valid(prices.SOL) ? prices.SOL : readCachedSol();
    if (valid(prices.SOL)) lastSol = { price: prices.SOL, at: now() };
    if (!valid(sol)) {
      try { await deps.requestSol(); } catch { /* explicit unavailable state */ }
      sol = readCachedSol();
    }
    return {
      USDC: valid(prices.USDC) ? prices.USDC : 1,
      USDT: valid(prices.USDT) ? prices.USDT : 1,
      ...(valid(sol) ? { SOL: sol } : {}),
    };
  };
}

const readPrices = createLendingDisplayPriceReader({
  cached: () => [...priceStore.prices, ...getMintPriceEntries()],
  requestSol: () => requestMintPrices([SOL_MINT], { [SOL_MINT]: 'SOL' }),
});

export function fetchLendingDisplayPrices(primary: () => Promise<Record<string, number>>) {
  // Bound the public source too; an unavailable price must not hang the screen.
  return readPrices(async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        primary(),
        new Promise<Record<string, number>>(resolve => { timer = setTimeout(() => resolve({}), 3000); }),
      ]);
    } finally { if (timer !== undefined) clearTimeout(timer); }
  });
}
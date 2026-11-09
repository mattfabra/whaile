import { XSTOCKS } from '@/config/xstocks';
import type { CryptoPrice } from '@/services/crypto/types';
import { getXStockUsdPrice } from './xstockPriceCache';

/** Read-only 24h token-market movement, resolved by mint, never stock ticker. */
async function fetchChanges(): Promise<Map<string, number>> {
  const changes = new Map<string, number>();
  const ids = XSTOCKS.map(s => s.mint).join(',');
  const endpoints = [
    `https://lite-api.jup.ag/price/v3?ids=${ids}`,
    `https://lite-api.jup.ag/tokens/v2/search?query=${ids}`,
  ];
  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3_000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) continue;
      const payload = await response.json();
      if (Array.isArray(payload)) {
        for (const row of payload) {
          const change = row?.stats24h?.priceChange;
          if (!changes.has(row?.id) && typeof change === 'number' && Number.isFinite(change) && change > -100) {
            changes.set(row.id, change);
          }
        }
      } else {
        const data = payload?.data ?? payload;
        for (const stock of XSTOCKS) {
          const change = data?.[stock.mint]?.priceChange24h;
          if (typeof change === 'number' && Number.isFinite(change) && change > -100) changes.set(stock.mint, change);
        }
      }
      if (changes.size === XSTOCKS.length) break;
    } catch {
      // Missing history is unknown, not a fabricated flat day.
    } finally {
      clearTimeout(timer);
    }
  }
  return changes;
}

export async function fetchXStockPrices(): Promise<CryptoPrice[] | null> {
  // One background quote at a time: never fill the screen-quote queue with
  // the whole catalog when a new price subscriber mounts.
  const readQuotes = async () => {
    const quotes: number[] = [];
    for (const stock of XSTOCKS) quotes.push(await getXStockUsdPrice(stock.symbol));
    return quotes;
  };
  const [changes, quotes] = await Promise.all([
    fetchChanges(),
    readQuotes(),
  ]);
  const results = XSTOCKS.map((s, index): CryptoPrice => ({
    symbol: s.symbol,
    name: s.name,
    mint: s.mint,
    // Preserve the existing wallet valuation source; no swap execution changes.
    price: quotes[index],
    change24h: changes.get(s.mint) ?? Number.NaN,
    volume24h: 0,
    marketCap: 0,
    lastUpdated: new Date().toISOString(),
    image: s.logoURI,
  })).filter(p => p.price > 0);
  return results.length ? results : null;
}
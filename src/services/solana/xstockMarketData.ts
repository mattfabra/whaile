import { XSTOCKS } from '@/config/xstocks';
import type { CryptoPrice } from '@/services/crypto/types';
import { getXStockUsdPrice } from './xstockPriceCache';
const observedPrices = new Map<string, { price: number; at: number }>();
const OBSERVATION_TTL_MS = 5 * 60_000;

/**
 * PENDÊNCIA (backlog item 5 — NÃO implementar ainda):
 * Quando a cotação do pool/Jupiter divergir muito da bolsa de referência
 * (ex.: CRWDx ~−10%), avaliar exibir o preço de referência da bolsa ao lado
 * do preço on-chain/pool. Decisão de produto ainda pendente; não inventar
 * cotação nem misturar fontes sem regra explícita de divergência.
 */

/** Read-only token market data, resolved by mint, never the underlying ticker. */
async function fetchMarketData() {
  const changes = new Map<string, number>();
  const prices = new Map<string, number>();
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
          if (XSTOCKS.some(s => s.mint === row?.id) && Number.isFinite(row?.usdPrice) && row.usdPrice > 0 && !prices.has(row.id)) prices.set(row.id, row.usdPrice);
          const change = row?.stats24h?.priceChange;
          if (!changes.has(row?.id) && typeof change === 'number' && Number.isFinite(change) && change > -100) {
            changes.set(row.id, change);
          }
        }
      } else {
        const data = payload?.data ?? payload;
        for (const stock of XSTOCKS) {
          const price = Number(data?.[stock.mint]?.usdPrice);
          if (Number.isFinite(price) && price > 0 && !prices.has(stock.mint)) prices.set(stock.mint, price);
          const change = data?.[stock.mint]?.priceChange24h;
          if (typeof change === 'number' && Number.isFinite(change) && change > -100) changes.set(stock.mint, change);
        }
      }
      if (changes.size === XSTOCKS.length && prices.size === XSTOCKS.length) break;
    } catch {
      // Missing history is unknown, not a fabricated flat day.
    } finally {
      clearTimeout(timer);
    }
  }
  return { changes, prices };
}

export async function fetchXStockPrices(): Promise<CryptoPrice[] | null> {
  const { changes, prices } = await fetchMarketData();
  const observedAt = Date.now();
  const timestamps = new Map<string, number>();
  for (const [mint, price] of prices) {
    observedPrices.set(mint, { price, at: observedAt });
    timestamps.set(mint, observedAt);
  }
  // Only missing mints need a read-only quote. Keep one fallback in flight,
  // never queue the whole catalog ahead of signing-time quotes.
  for (const stock of XSTOCKS) {
    if (prices.has(stock.mint)) continue;
    const quote = await getXStockUsdPrice(stock.symbol);
    if (Number.isFinite(quote) && quote > 0) prices.set(stock.mint, quote);
    else {
      const previous = observedPrices.get(stock.mint);
      if (previous && Date.now() - previous.at < OBSERVATION_TTL_MS) {
        prices.set(stock.mint, previous.price);
        timestamps.set(stock.mint, previous.at);
      }
    }
  }
  const results = XSTOCKS.map((s): CryptoPrice => ({
    symbol: s.symbol,
    name: s.name,
    mint: s.mint,
    price: prices.get(s.mint) ?? 0,
    change24h: changes.get(s.mint) ?? Number.NaN,
    volume24h: 0,
    marketCap: 0,
    lastUpdated: new Date(timestamps.get(s.mint) ?? Date.now()).toISOString(),
    image: s.logoURI,
  })).filter(p => p.price > 0);
  return results.length ? results : null;
}
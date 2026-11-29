import { afterEach, describe, expect, it, vi } from 'vitest';
import { XSTOCKS } from '@/config/xstocks';
import { fetchXStockPrices } from '@/services/solana/xstockMarketData';
import { previousMarketValue } from '@/utils/portfolioMarketChange';
import { getXStockUsdPrice } from '@/services/solana/xstockPriceCache';

vi.mock('@/services/solana/xstockPriceCache', () => ({
  getXStockUsdPrice: vi.fn(async () => 100),
}));
afterEach(() => { vi.unstubAllGlobals(); vi.mocked(getXStockUsdPrice).mockReset().mockResolvedValue(100); });

describe('xStock 24h market data', () => {
  it('keeps only one catalog valuation in flight so user quotes are not queued behind all stocks', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}) })));
    let release: (price: number) => void = () => {};
    vi.mocked(getXStockUsdPrice).mockClear().mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const pending = fetchXStockPrices();
    await vi.waitFor(() => expect(getXStockUsdPrice).toHaveBeenCalledTimes(1));
    expect(getXStockUsdPrice).toHaveBeenCalledTimes(1);
    release(100);
    const prices = await pending;
    expect(getXStockUsdPrice).toHaveBeenCalledTimes(XSTOCKS.length);
    expect(prices).toHaveLength(XSTOCKS.length);
  });
  it.each(XSTOCKS)('$symbol uses direct price and movement matched by its mint', async stock => {
    const data = Object.fromEntries(XSTOCKS.map(s => [s.mint, { usdPrice: 200, priceChange24h: s.mint === stock.mint ? 3.42 : -1.5 }]));
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => data })));
    const prices = await fetchXStockPrices();
    expect(prices?.find(p => p.mint === stock.mint)).toMatchObject({ symbol: stock.symbol, price: 200, change24h: 3.42 });
    expect(getXStockUsdPrice).not.toHaveBeenCalled();
  });

  it('preserves genuine zero and negative percentages without multiplying by 100', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => Object.fromEntries(XSTOCKS.map((s, i) => [s.mint, { priceChange24h: i === 0 ? 0 : -2.5 }])) })));
    const prices = await fetchXStockPrices();
    expect(prices?.[0].change24h).toBe(0);
    expect(prices?.[1].change24h).toBe(-2.5);
  });

  it('falls back to token stats by mint when Price API omits the baseline', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/price/') ? {} : XSTOCKS.map(s => ({ id: s.mint, stats24h: { priceChange: 10.82 } })) })));
    expect((await fetchXStockPrices())?.find(p => p.symbol === 'SPCXx')?.change24h).toBe(10.82);
  });

  it('does not invent zero movement or portfolio baselines when providers fail', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Unavailable'); }));
    const prices = await fetchXStockPrices();
    expect(prices).toHaveLength(XSTOCKS.length);
    for (const price of prices ?? []) {
      expect(Number.isNaN(price.change24h)).toBe(true);
      expect(previousMarketValue(price.price, price.change24h)).toBeNull();
    }
  });
  it('keeps a recently observed mint price when both current providers and quotes fail', async () => {
    const stock = XSTOCKS.find(s => s.symbol === 'SNDKx');
    if (!stock) throw new Error('SanDisk missing');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ [stock.mint]: { usdPrice: 86.04 } }) })));
    const first = await fetchXStockPrices();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Offline'); }));
    vi.mocked(getXStockUsdPrice).mockResolvedValue(0);
    const second = await fetchXStockPrices();
    expect(second?.find(s => s.mint === stock.mint)?.price).toBe(86.04);
    expect(second?.find(s => s.mint === stock.mint)?.lastUpdated).toBe(first?.find(s => s.mint === stock.mint)?.lastUpdated);
    expect(Number.isNaN(second?.find(s => s.mint === stock.mint)?.change24h)).toBe(true);
  });
});
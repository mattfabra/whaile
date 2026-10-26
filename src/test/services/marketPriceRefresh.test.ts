import { describe, expect, it, vi } from 'vitest';
import { runBackgroundPriceCheck } from '@/services/crypto/priceHooks';
import { priceStore } from '@/services/crypto/price/priceStore';
import { fetchCryptoData } from '@/services/crypto/coingeckoApi';

vi.mock('@/services/crypto/coingeckoApi', () => ({ fetchCryptoData: vi.fn() }));
vi.mock('@/services/solana/mintPriceCache', () => ({}));
vi.mock('@/services/solana/xstockMarketData', () => ({}));

describe('Market refresh', () => {
  it('publishes a successful market quote even below the old 1% threshold', async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    const prior = { symbol: 'SOL', name: 'Solana', price: 100, change24h: 0,
      volume24h: 0, marketCap: 0, lastUpdated: new Date(0).toISOString() };
    priceStore.prices = [prior];
    priceStore.lastUpdate = new Date(0);
    vi.mocked(fetchCryptoData).mockResolvedValue([{ ...prior, price: 100.1, lastUpdated: new Date().toISOString() }]);
    await runBackgroundPriceCheck(() => false);
    expect(priceStore.prices[0].price).toBe(100.1);
    expect(priceStore.lastUpdate.getTime()).toBeGreaterThan(0);
  });
});
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPriceHistory, isSparseHistory } from '@/services/crypto/coingeckoApi';

const HOUR = 3_600_000;
const dense = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [Date.now() - (n - i) * HOUR, 1400 + i]);

afterEach(() => vi.unstubAllGlobals());

describe('histórico de preço das ações da Ondo', () => {
  it('candles antigos fora do período contam como histórico vazio', () => {
    const old: [number, number][] = [[Date.now() - 30 * 24 * HOUR, 1500], [Date.now() - 8 * 24 * HOUR, 1480], [Date.now() - 2 * HOUR, 1450]];
    expect(isSparseHistory(old, 7)).toBe(true);
    expect(isSparseHistory(dense(100), 7)).toBe(false);
  });

  it('MELI pede o histórico de mercado ao servidor e não usa os candles on-chain', async () => {
    const urls: string[] = [];
    const market = dense(120);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(String(url));
      return { ok: true, status: 200, json: async () => ({ prices: market, source: 'market' }) };
    }));
    const result = await fetchPriceHistory('MELIx', 7);
    expect(result.prices).toEqual(market);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('crypto-price-proxy');
    expect(urls[0]).toContain('mint=EWwdgGshGngcMpDV34pWZRSu5bkAuiKuKTTHKQ8ondo');
    expect(urls[0]).toContain('market=1');
  });
});

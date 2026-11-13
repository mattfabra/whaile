import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchPriceHistory } from '@/services/crypto/coingeckoApi';

afterEach(() => vi.restoreAllMocks());

describe('xStock price history', () => {
  it('reads real Jupiter candles by the xStock mint', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      candles: [{ time: 100, close: 400 }, { time: 200, close: 0 }, { time: 300, close: 401 }],
    })));
    const res = await fetchPriceHistory('TSLAx', 7);
    expect(String(spy.mock.calls[0][0])).toContain('XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB');
    expect(res.prices).toEqual([[100000, 400], [300000, 401]]);
  });
});

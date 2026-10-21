import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPriceHistory } from '@/services/crypto/coingeckoApi';

afterEach(() => vi.unstubAllGlobals());

describe('Market history without provider support', () => {
  it('treats an older proxy unsupported-symbol response as empty history', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: 'Unsupported cryptocurrency symbol' }), { status: 400 },
    )));
    const result = await fetchPriceHistory('UNKNOWN_TOKEN', 7);
    expect(result.prices).toEqual([]);
    expect(result.unavailable).toBe(true);
  });

  it('preserves a successful real AAVE history response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ prices: [[1792597365072, 150]] }), { status: 200 },
    )));
    expect((await fetchPriceHistory('AAVE', 7)).prices).toEqual([[1792597365072, 150]]);
  });
});
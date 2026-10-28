import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPriceHistory, SYMBOL_TO_ID } from '@/services/crypto/coingeckoApi';
import { getMarketHistoryId } from '../../../supabase/functions/crypto-price-proxy/symbolIds';

afterEach(() => vi.unstubAllGlobals());

describe('Market history without provider support', () => {
  it('maps XMR to monero for current prices and proxy history', () => {
    expect(SYMBOL_TO_ID.XMR).toBe('monero');
    expect(getMarketHistoryId('XMR')).toBe('monero');
  });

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
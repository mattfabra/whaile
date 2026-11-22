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
  it('falls back to actual Jupiter candles by mint after CoinGecko proxy returns 429', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ error: 'throttled' }), { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ candles: [{ time: 1795309200, close: 140 }, { time: 1795395600, close: 145 }] }), { status: 200 }));
    vi.stubGlobal('fetch', fetcher);
    expect((await fetchPriceHistory('SOL', 90)).prices).toEqual([[1795309200000, 140], [1795395600000, 145]]);
    expect(fetcher.mock.calls[1][0]).toContain('So11111111111111111111111111111111111111112');
    expect(fetcher.mock.calls[1][0]).toContain('interval=1_DAY');
  });
  it('uses real candles on a network failure and never fills missing samples', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(new Response(JSON.stringify({ candles: [{ time: 1795309200, close: 100 }] }))));
    expect((await fetchPriceHistory('AAVE', 90)).prices).toEqual([[1795309200000, 100]]);
  });
  it('keeps failure explicit if both providers are unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    await expect(fetchPriceHistory('SOL', 90)).rejects.toThrow('network');
  });
});
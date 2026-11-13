import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCryptoPriceChart } from '@/hooks/useCryptoPriceChart';
import { withObservedSpot } from '@/services/crypto/realChartData';
import { fetchPriceHistory } from '@/services/crypto/coingeckoApi';

vi.mock('@/services/crypto/coingeckoApi', () => ({
  fetchPriceHistory: vi.fn(), SYMBOL_TO_ID: { SOL: 'solana', BTC: 'bitcoin', ETH: 'ethereum' },
}));
afterEach(() => vi.clearAllMocks());

describe('Real chart prices', () => {
  it('does not manufacture SOL history when the provider fails', async () => {
    vi.mocked(fetchPriceHistory).mockRejectedValue(new Error('Unavailable'));
    const { result } = renderHook(() => useCryptoPriceChart('SOL', '7d'));
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.chartData).toEqual([]);
    expect(result.current.lastUpdate).toBeNull();
  });

  it('does not invent xStock history from the current price or 24h change', async () => {
    vi.mocked(fetchPriceHistory).mockResolvedValueOnce({ prices: [] });
    const { result } = renderHook(() => useCryptoPriceChart('TSLAx', '7d', {
      basePrice: 400, change24h: 5, priceUpdatedAt: new Date().toISOString(),
    }));
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.chartData).toHaveLength(1);
    expect(result.current.chartData[0].price).toBe(400);
    expect(fetchPriceHistory).toHaveBeenCalledWith('TSLAX', 7);
  });

  it('preserves history prices and only appends a newer observed quote', () => {
    const history = [{ price: 100, timestamp: 1000, date: '1970-01-01', time: '00:00' }];
    expect(withObservedSpot(history, 101.36, 2000).map(p => p.price)).toEqual([100, 101.36]);
    expect(withObservedSpot(history, 999, 500)).toBe(history);
    expect(withObservedSpot(history, 0, 2000)).toBe(history);
  });

  it('keeps real cached history, without relabeling it as newly fetched, on refresh failure', async () => {
    const timestamp = Date.now() - 60_000;
    vi.mocked(fetchPriceHistory).mockResolvedValueOnce({ prices: [[timestamp, 101.36]] });
    const { result } = renderHook(() => useCryptoPriceChart('BTC', '7d'));
    await waitFor(() => expect(result.current.chartData).toHaveLength(1));
    vi.mocked(fetchPriceHistory).mockRejectedValueOnce(new Error('Unavailable'));
    act(() => result.current.refreshData());
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.chartData[0].price).toBe(101.36);
    expect(result.current.lastUpdate?.getTime()).toBe(timestamp);
  });
});
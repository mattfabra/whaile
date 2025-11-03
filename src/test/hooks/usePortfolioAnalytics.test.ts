import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePortfolioAnalytics } from '@/hooks/usePortfolioAnalytics';

vi.mock('@/contexts/WalletContext', () => ({
  useWallet: () => ({
    assets: [
      { symbol: 'BTC', name: 'Bitcoin', amount: 1, value: 50000 },
      { symbol: 'ETH', name: 'Ethereum', amount: 10, value: 20000 },
    ],
    transactions: [
      {
        id: '1',
        type: 'buy',
        amount: 1,
        asset: 'Bitcoin',
        symbol: 'BTC',
        price: 45000,
        timestamp: new Date(),
        status: 'completed',
      },
    ],
  }),
}));

describe('usePortfolioAnalytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should calculate portfolio metrics', async () => {
    const { result } = renderHook(() => usePortfolioAnalytics());

    // Wait for loading to complete
    await new Promise(resolve => setTimeout(resolve, 100));

    expect(result.current.metrics).toBeDefined();
    expect(result.current.metrics.totalValue).toBeGreaterThan(0);
  });

  it('should calculate asset allocation', async () => {
    const { result } = renderHook(() => usePortfolioAnalytics());

    await new Promise(resolve => setTimeout(resolve, 100));

    expect(result.current.allocation).toBeDefined();
    expect(result.current.allocation.length).toBeGreaterThan(0);
  });

  it('should generate historical data', async () => {
    const { result } = renderHook(() => usePortfolioAnalytics());

    await new Promise(resolve => setTimeout(resolve, 100));

    expect(result.current.historicalData).toBeDefined();
    expect(result.current.historicalData.length).toBeGreaterThan(0);
  });
});

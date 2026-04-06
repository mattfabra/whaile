import { describe, it, expect, vi, beforeEach, test } from 'vitest';
import { 
  calculatePoolUtilization,
  getTokenAPY,
  getTokenAPR,
  getTokenLiquidity,
  calculateProjectedEarnings,
  calculateProjectedCost,
  calculateAccumulatedInterest,
  calculateLendingTotals
} from '../calculations';
import * as storage from '../storage';
import { TOKEN_LENDING_RATES, DEFAULT_RATE, TOKEN_LIQUIDITY } from '../constants';

vi.mock('../storage', () => ({
  loadLendingPositions: vi.fn().mockReturnValue([]),
  loadBorrowingPositions: vi.fn().mockReturnValue([]),
  saveLendingPositions: vi.fn(),
  saveBorrowingPositions: vi.fn(),
}));

describe('Lending Calculations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(storage.loadLendingPositions).mockReturnValue([]);
    vi.mocked(storage.loadBorrowingPositions).mockReturnValue([]);
  });

  describe('calculatePoolUtilization', () => {
    test('should calculate correct utilization rate', () => {
      vi.mocked(storage.loadLendingPositions).mockReturnValue([
        { id: '1', asset: 'BTC', amount: 10, apy: 3.5, startDate: '', interest: 0 },
      ]);
      vi.mocked(storage.loadBorrowingPositions).mockReturnValue([
        { id: '1', asset: 'BTC', amount: 5, apr: 5.2, startDate: '', interest: 0, collateral: { asset: '', amount: 0, value: 0 } }
      ]);

      const result = calculatePoolUtilization('BTC');
      expect(result).toBe(0.5);
    });

    test('should return 0 when no supplied for token', () => {
      const result = calculatePoolUtilization('BTC');
      expect(result).toBe(0);
    });
  });

  describe('getTokenAPY', () => {
    test('should return APY based on base rate', () => {
      const result = getTokenAPY('BTC');
      expect(result).toBeGreaterThanOrEqual(TOKEN_LENDING_RATES.BTC.apy);
    });

    test('should return default APY for unknown tokens', () => {
      const result = getTokenAPY('UNKNOWN');
      expect(result).toBeGreaterThanOrEqual(DEFAULT_RATE.apy);
    });
  });

  describe('getTokenAPR', () => {
    test('should return APR based on base rate', () => {
      expect(getTokenAPR('BTC')).toBeGreaterThanOrEqual(TOKEN_LENDING_RATES.BTC.apr);
    });

    test('should return default APR for unknown tokens', () => {
      expect(getTokenAPR('UNKNOWN')).toBeGreaterThanOrEqual(DEFAULT_RATE.apr);
    });
  });

  describe('getTokenLiquidity', () => {
    test('should return correct liquidity for known tokens', () => {
      expect(getTokenLiquidity('BTC')).toBe(TOKEN_LIQUIDITY.BTC);
    });

    test('should return default liquidity for unknown tokens', () => {
      expect(getTokenLiquidity('UNKNOWN')).toBe(500000);
    });
  });

  describe('calculateProjectedEarnings', () => {
    test('should calculate correct earnings for 1 year', () => {
      const result = calculateProjectedEarnings(1000, 5);
      expect(result).toBe(50);
    });

    test('should calculate correct earnings for partial year', () => {
      const result = calculateProjectedEarnings(1000, 5, 73);
      expect(result).toBeCloseTo(10, 0);
    });
  });

  describe('calculateProjectedCost', () => {
    test('should calculate correct cost', () => {
      const result = calculateProjectedCost(1000, 5, 365);
      expect(result).toBe(50);
    });
  });

  describe('calculateAccumulatedInterest', () => {
    test('should calculate interest for a position', () => {
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const position = {
        id: '1',
        asset: 'BTC',
        amount: 1000,
        apy: 5,
        startDate,
        interest: 0
      };

      const result = calculateAccumulatedInterest(position);
      expect(result).toBeGreaterThan(0);
    });
  });

  describe('calculateLendingTotals', () => {
    test('should calculate lending totals', () => {
      vi.mocked(storage.loadLendingPositions).mockReturnValue([
        { id: '1', asset: 'BTC', amount: 1, apy: 3.5, startDate: '', interest: 0.01 },
        { id: '2', asset: 'ETH', amount: 10, apy: 4.2, startDate: '', interest: 0.05 },
      ]);

      const totals = calculateLendingTotals();
      expect(totals.totalLent).toBe(11);
      expect(totals.totalBorrowed).toBe(0);
    });
  });
});

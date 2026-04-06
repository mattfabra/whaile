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
  loadLendingPositions: vi.fn(),
  loadBorrowingPositions: vi.fn(),
  saveLendingPositions: vi.fn(),
  saveBorrowingPositions: vi.fn(),
}));

describe('Lending Calculations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getTokenAPY', () => {
    test('should return correct APY for known tokens', () => {
      const result = getTokenAPY('BTC');
      expect(result).toBeGreaterThanOrEqual(TOKEN_LENDING_RATES.BTC.apy);
    });

    test('should return default APY for unknown tokens', () => {
      const result = getTokenAPY('UNKNOWN');
      expect(result).toBeGreaterThanOrEqual(DEFAULT_RATE.apy);
    });
  });

  describe('getTokenAPR', () => {
    test('should return correct APR for known tokens', () => {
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
      vi.mocked(storage.loadLendingPositions).mockReturnValue([]);
      vi.mocked(storage.loadBorrowingPositions).mockReturnValue([]);

      const result = calculatePoolUtilization('BTC');
      expect(result).toBe(0);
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
});

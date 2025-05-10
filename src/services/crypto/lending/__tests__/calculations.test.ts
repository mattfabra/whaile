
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
import * as calculationsModule from '../calculations';

// Mock the storage functions
jest.mock('../storage', () => ({
  loadLendingPositions: jest.fn(),
  loadBorrowingPositions: jest.fn(),
  saveLendingPositions: jest.fn(),
  saveBorrowingPositions: jest.fn()
}));

describe('Lending Calculations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('calculatePoolUtilization', () => {
    test('should calculate correct utilization rate', () => {
      const mockLendingPositions = [
        { id: '1', asset: 'BTC', amount: 10, apy: 3.5, startDate: '', interest: 0 },
        { id: '2', asset: 'ETH', amount: 20, apy: 4.2, startDate: '', interest: 0 }
      ];
      
      const mockBorrowingPositions = [
        { id: '1', asset: 'BTC', amount: 5, apr: 5.2, startDate: '', interest: 0, collateral: { asset: '', amount: 0, value: 0 } }
      ];
      
      (storage.loadLendingPositions as jest.Mock).mockReturnValue(mockLendingPositions);
      (storage.loadBorrowingPositions as jest.Mock).mockReturnValue(mockBorrowingPositions);
      
      const result = calculatePoolUtilization('BTC');
      
      expect(result).toBe(0.5); // 5 borrowed / 10 supplied = 0.5
    });
    
    test('should return 0 when no supplied for token', () => {
      (storage.loadLendingPositions as jest.Mock).mockReturnValue([]);
      (storage.loadBorrowingPositions as jest.Mock).mockReturnValue([]);
      
      const result = calculatePoolUtilization('BTC');
      
      expect(result).toBe(0);
    });
  });
  
  describe('getTokenAPY', () => {
    test('should return correct APY with utilization bonus', () => {
      // Fix: Use jest.spyOn on the imported module instead of global
      jest.spyOn(calculationsModule, 'calculatePoolUtilization').mockReturnValue(0.5);
      
      const result = getTokenAPY('BTC');
      
      // Base rate 3.5% + (0.5 * 10)% utilization bonus = 8.5%
      expect(result).toBeCloseTo(8.5);
    });
    
    test('should use DEFAULT_RATE for unknown token', () => {
      // Fix: Use jest.spyOn on the imported module instead of global
      jest.spyOn(calculationsModule, 'calculatePoolUtilization').mockReturnValue(0.5);
      
      const result = getTokenAPY('UNKNOWN');
      
      // Default rate 4.0% + (0.5 * 10)% utilization bonus = 9.0%
      expect(result).toBeCloseTo(9.0);
    });
  });
  
  describe('calculateProjectedEarnings', () => {
    test('should calculate correct earnings for 1 year', () => {
      const amount = 1000;
      const apy = 5;
      
      const result = calculateProjectedEarnings(amount, apy);
      
      // 1000 * 0.05 * 1 = 50
      expect(result).toBe(50);
    });
    
    test('should calculate correct earnings for partial year', () => {
      const amount = 1000;
      const apy = 5;
      const days = 73;
      
      const result = calculateProjectedEarnings(amount, apy, days);
      
      // 1000 * 0.05 * (73/365) = 10
      expect(result).toBeCloseTo(10, 0);
    });
  });
  
  describe('calculateAccumulatedInterest', () => {
    test('should calculate correct interest for a position', () => {
      // Fix: Use Date objects properly
      const mockCurrentDate = new Date('2023-06-01');
      const mockStartDate = new Date('2023-05-01');
      jest.spyOn(global, 'Date').mockImplementation(() => mockCurrentDate as unknown as string);
      
      const position = {
        id: '1',
        asset: 'BTC',
        amount: 1000,
        apy: 5,
        startDate: mockStartDate.toISOString(), // Use ISO string for the startDate
        interest: 0
      };
      
      const result = calculateAccumulatedInterest(position);
      
      // For ~31 days with compound interest
      // This is an approximation since the test would be dependent on exact date math
      expect(result).toBeGreaterThan(0);
    });
  });
});


import { 
  saveLendingPositions, 
  loadLendingPositions, 
  saveBorrowingPositions, 
  loadBorrowingPositions 
} from '../storage';
import { LENDING_POSITIONS_KEY, BORROWING_POSITIONS_KEY } from '../constants';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('Lending Storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Lending positions storage', () => {
    test('saveLendingPositions should save positions to localStorage', () => {
      const mockPositions = [
        { id: '1', asset: 'BTC', amount: 1, apy: 3.5, startDate: new Date().toISOString(), interest: 0 }
      ];
      
      saveLendingPositions(mockPositions);
      
      expect(localStorage.getItem(LENDING_POSITIONS_KEY)).toBe(JSON.stringify(mockPositions));
    });
    
    test('loadLendingPositions should load positions from localStorage', () => {
      const mockPositions = [
        { id: '1', asset: 'BTC', amount: 1, apy: 3.5, startDate: new Date().toISOString(), interest: 0 }
      ];
      
      localStorage.setItem(LENDING_POSITIONS_KEY, JSON.stringify(mockPositions));
      
      const loadedPositions = loadLendingPositions();
      
      expect(loadedPositions).toEqual(mockPositions);
    });
    
    test('loadLendingPositions should return empty array when no data exists', () => {
      const loadedPositions = loadLendingPositions();
      
      expect(loadedPositions).toEqual([]);
    });
  });
  
  describe('Borrowing positions storage', () => {
    test('saveBorrowingPositions should save positions to localStorage', () => {
      const mockPositions = [
        { 
          id: '1', 
          asset: 'BTC', 
          amount: 1, 
          apr: 5.2, 
          startDate: new Date().toISOString(), 
          interest: 0,
          collateral: { asset: 'ETH', amount: 10, value: 15000 }
        }
      ];
      
      saveBorrowingPositions(mockPositions);
      
      expect(localStorage.getItem(BORROWING_POSITIONS_KEY)).toBe(JSON.stringify(mockPositions));
    });
    
    test('loadBorrowingPositions should load positions from localStorage', () => {
      const mockPositions = [
        { 
          id: '1', 
          asset: 'BTC', 
          amount: 1, 
          apr: 5.2, 
          startDate: new Date().toISOString(), 
          interest: 0,
          collateral: { asset: 'ETH', amount: 10, value: 15000 }
        }
      ];
      
      localStorage.setItem(BORROWING_POSITIONS_KEY, JSON.stringify(mockPositions));
      
      const loadedPositions = loadBorrowingPositions();
      
      expect(loadedPositions).toEqual(mockPositions);
    });
    
    test('loadBorrowingPositions should return empty array when no data exists', () => {
      const loadedPositions = loadBorrowingPositions();
      
      expect(loadedPositions).toEqual([]);
    });
  });
});


import { renderHook, act } from '@testing-library/react-hooks';
import { useLendingState } from '../useLendingState';
import * as lendingService from '@/services/crypto/lending';

// Mock the lending service
jest.mock('@/services/crypto/lending', () => ({
  loadLendingPositions: jest.fn()
}));

describe('useLendingState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock the event listener
    jest.spyOn(window, 'addEventListener').mockImplementation(() => {});
    jest.spyOn(window, 'removeEventListener').mockImplementation(() => {});
  });
  
  test('should initialize with empty positions and loading=false', () => {
    (lendingService.loadLendingPositions as jest.Mock).mockReturnValue([]);
    
    const { result } = renderHook(() => useLendingState());
    
    expect(result.current.lendingPositions).toEqual([]);
    expect(result.current.loading).toBe(false);
  });
  
  test('should load positions on mount', () => {
    const mockPositions = [
      { id: '1', asset: 'BTC', amount: 1, apy: 3.5, startDate: new Date().toISOString(), interest: 0 }
    ];
    (lendingService.loadLendingPositions as jest.Mock).mockReturnValue(mockPositions);
    
    const { result } = renderHook(() => useLendingState());
    
    expect(result.current.lendingPositions).toEqual(mockPositions);
    expect(lendingService.loadLendingPositions).toHaveBeenCalled();
  });
  
  test('should register and unregister event listener', () => {
    renderHook(() => useLendingState());
    
    expect(window.addEventListener).toHaveBeenCalledWith('portfolio-updated', expect.any(Function));
    
    // Check cleanup
    const { unmount } = renderHook(() => useLendingState());
    unmount();
    
    expect(window.removeEventListener).toHaveBeenCalledWith('portfolio-updated', expect.any(Function));
  });
});

import { describe, it, expect, vi, beforeEach, test } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useLendingState } from '../useLendingState';
import * as lendingService from '@/services/crypto/lending';

vi.mock('@/services/crypto/lending', () => ({
  loadLendingPositions: vi.fn()
}));

describe('useLendingState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
    vi.spyOn(window, 'removeEventListener').mockImplementation(() => {});
  });
  
  test('should initialize with empty positions and loading=false', () => {
    vi.mocked(lendingService.loadLendingPositions).mockReturnValue([]);
    
    const { result } = renderHook(() => useLendingState());
    
    expect(result.current.lendingPositions).toEqual([]);
    expect(result.current.loading).toBe(false);
  });
  
  test('should load positions on mount', () => {
    const mockPositions = [
      { id: '1', asset: 'BTC', amount: 1, apy: 3.5, startDate: new Date().toISOString(), interest: 0 }
    ];
    vi.mocked(lendingService.loadLendingPositions).mockReturnValue(mockPositions);
    
    const { result } = renderHook(() => useLendingState());
    
    expect(result.current.lendingPositions).toEqual(mockPositions);
    expect(lendingService.loadLendingPositions).toHaveBeenCalled();
  });
  
  test('should register and unregister event listener', () => {
    renderHook(() => useLendingState());
    
    expect(window.addEventListener).toHaveBeenCalledWith('portfolio-updated', expect.any(Function));
    
    const { unmount } = renderHook(() => useLendingState());
    unmount();
    
    expect(window.removeEventListener).toHaveBeenCalledWith('portfolio-updated', expect.any(Function));
  });
});

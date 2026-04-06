import { describe, it, expect, vi, beforeEach, test } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLendingOperations } from '../useLendingOperations';
import { useToast } from '@/components/ui/use-toast';
import { useWallet } from '@/contexts/WalletContext';
import * as lendingService from '@/services/crypto/lending';

vi.mock('@/components/ui/use-toast', () => ({
  useToast: vi.fn()
}));

vi.mock('@/contexts/WalletContext', () => ({
  useWallet: vi.fn()
}));

vi.mock('@/services/crypto/lending', () => ({
  createLendingPosition: vi.fn(),
  withdrawLendingPosition: vi.fn()
}));

describe('useLendingOperations', () => {
  const mockSetLendingPositions = vi.fn();
  const mockSetLoading = vi.fn();
  const mockToast = { toast: vi.fn() };
  const mockWallet = { 
    assets: [{ symbol: 'BTC', amount: 10, value: 400000 }],
    sellAsset: vi.fn(),
    addAsset: vi.fn()
  };
  
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useToast).mockReturnValue(mockToast as any);
    vi.mocked(useWallet).mockReturnValue(mockWallet as any);
  });
  
  describe('createLendingPosition', () => {
    test('should create position successfully', async () => {
      const mockNewPosition = { 
        id: '123', 
        asset: 'BTC', 
        amount: 1, 
        apy: 3.5, 
        startDate: new Date().toISOString(),
        interest: 0
      };
      
      vi.mocked(lendingService.createLendingPosition).mockReturnValue(mockNewPosition as any);
      
      const { result } = renderHook(() => 
        useLendingOperations(mockSetLendingPositions, mockSetLoading)
      );
      
      let success;
      await act(async () => {
        success = await result.current.createLendingPosition('BTC', 1, 3.5);
      });
      
      expect(success).toBe(true);
      expect(mockSetLoading).toHaveBeenCalledWith(true);
      expect(mockSetLoading).toHaveBeenCalledWith(false);
      expect(lendingService.createLendingPosition).toHaveBeenCalledWith('BTC', 1, 3.5);
      expect(mockWallet.sellAsset).toHaveBeenCalled();
      expect(mockSetLendingPositions).toHaveBeenCalled();
      expect(mockToast.toast).toHaveBeenCalled();
    });
    
    test('should fail when user has insufficient balance', async () => {
      const { result } = renderHook(() => 
        useLendingOperations(mockSetLendingPositions, mockSetLoading)
      );
      
      let success;
      await act(async () => {
        success = await result.current.createLendingPosition('BTC', 100, 3.5);
      });
      
      expect(success).toBe(false);
      expect(mockToast.toast).toHaveBeenCalledWith(expect.objectContaining({
        variant: 'destructive'
      }));
      expect(lendingService.createLendingPosition).not.toHaveBeenCalled();
    });
  });
  
  describe('withdrawLending', () => {
    test('should withdraw successfully', async () => {
      const mockPosition = {
        id: '123',
        asset: 'BTC',
        amount: 1,
        apy: 3.5,
        startDate: new Date().toISOString(),
        interest: 0
      };
      
      vi.mocked(lendingService.withdrawLendingPosition).mockReturnValue({
        success: true,
        newPosition: { ...mockPosition, amount: 0.5 }
      } as any);
      
      const mockPositions = [mockPosition];
      mockSetLendingPositions.mockImplementation(callback => {
        callback(mockPositions);
        return mockPositions;
      });
      
      const { result } = renderHook(() => 
        useLendingOperations(mockSetLendingPositions, mockSetLoading)
      );
      
      let success;
      await act(async () => {
        success = await result.current.withdrawLending('123', 0.5);
      });
      
      expect(success).toBe(true);
      expect(mockSetLoading).toHaveBeenCalledWith(true);
      expect(mockSetLoading).toHaveBeenCalledWith(false);
      expect(lendingService.withdrawLendingPosition).toHaveBeenCalledWith('123', 0.5);
      expect(mockSetLendingPositions).toHaveBeenCalled();
      expect(mockToast.toast).toHaveBeenCalled();
    });
    
    test('should handle withdrawal failure', async () => {
      vi.mocked(lendingService.withdrawLendingPosition).mockReturnValue({
        success: false
      } as any);
      
      const { result } = renderHook(() => 
        useLendingOperations(mockSetLendingPositions, mockSetLoading)
      );
      
      let success;
      await act(async () => {
        success = await result.current.withdrawLending('123', 0.5);
      });
      
      expect(success).toBe(false);
      expect(mockToast.toast).toHaveBeenCalledWith(expect.objectContaining({
        variant: 'destructive'
      }));
    });
  });
});

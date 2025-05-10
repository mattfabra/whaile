
import { renderHook, act } from '@testing-library/react-hooks';
import { useLendingOperations } from '../useLendingOperations';
import { useToast } from '@/components/ui/use-toast';
import { useWallet } from '@/contexts/WalletContext';
import * as lendingService from '@/services/crypto/lending';

// Mock the dependencies
jest.mock('@/components/ui/use-toast', () => ({
  useToast: jest.fn()
}));

jest.mock('@/contexts/WalletContext', () => ({
  useWallet: jest.fn()
}));

jest.mock('@/services/crypto/lending', () => ({
  createLendingPosition: jest.fn(),
  withdrawLendingPosition: jest.fn()
}));

describe('useLendingOperations', () => {
  const mockSetLendingPositions = jest.fn();
  const mockSetLoading = jest.fn();
  const mockToast = { toast: jest.fn() };
  const mockWallet = { 
    assets: [{ symbol: 'BTC', amount: 10, value: 400000 }],
    sellAsset: jest.fn(),
    addAsset: jest.fn()
  };
  
  beforeEach(() => {
    jest.clearAllMocks();
    (useToast as jest.Mock).mockReturnValue(mockToast);
    (useWallet as jest.Mock).mockReturnValue(mockWallet);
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
      
      (lendingService.createLendingPosition as jest.Mock).mockReturnValue(mockNewPosition);
      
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
      
      (lendingService.withdrawLendingPosition as jest.Mock).mockReturnValue({
        success: true,
        newPosition: { ...mockPosition, amount: 0.5 }
      });
      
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
      (lendingService.withdrawLendingPosition as jest.Mock).mockReturnValue({
        success: false
      });
      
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

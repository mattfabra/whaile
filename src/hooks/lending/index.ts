
import { useLendingState } from './useLendingState';
import { useLendingOperations } from './useLendingOperations';
import { calculateLendingTotals } from '@/services/crypto/lending';

export function useLending() {
  const { 
    lendingPositions, 
    setLendingPositions, 
    loading, 
    setLoading 
  } = useLendingState();
  
  const { 
    createLendingPosition, 
    withdrawLending 
  } = useLendingOperations(setLendingPositions, setLoading);

  return {
    lendingPositions,
    loading,
    createLendingPosition,
    withdrawLending
  };
}

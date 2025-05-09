
import { useState, useEffect } from 'react';
import { useLending } from './useLending';
import { useBorrowing } from './useBorrowing';
import { useInsurancePools } from './useInsurancePools';
import { calculateLendingTotals } from '@/services/crypto/lending/lendingService';

export function useInsurance() {
  const [totals, setTotals] = useState({ totalLent: 0, totalBorrowed: 0 });
  
  const lending = useLending();
  const borrowing = useBorrowing();
  const insurance = useInsurancePools();
  
  // Recalculate totals when positions change
  useEffect(() => {
    const { totalLent, totalBorrowed } = calculateLendingTotals();
    setTotals({ totalLent, totalBorrowed });
  }, [lending.lendingPositions, borrowing.borrowingPositions]);
  
  // Listen for portfolio updates to recalculate totals
  useEffect(() => {
    const handlePortfolioUpdate = () => {
      const { totalLent, totalBorrowed } = calculateLendingTotals();
      setTotals({ totalLent, totalBorrowed });
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate);
    };
  }, []);
  
  // Combine loading state
  const loading = lending.loading || borrowing.loading || insurance.loading;

  // Return combined hooks
  return {
    // Lending properties and methods
    lendingPositions: lending.lendingPositions,
    createLendingPosition: lending.createLendingPosition,
    withdrawLending: lending.withdrawLending,
    
    // Borrowing properties and methods
    borrowingPositions: borrowing.borrowingPositions,
    createBorrowingPosition: borrowing.createBorrowingPosition,
    repayBorrowing: borrowing.repayBorrowing,
    
    // Insurance properties and methods
    contributions: insurance.contributions,
    policies: insurance.policies,
    claims: insurance.claims,
    contributeToPool: insurance.contributeToPool,
    createClaim: insurance.createClaim,
    claimRewards: insurance.claimRewards,
    
    // Shared properties
    loading,
    totals
  };
}

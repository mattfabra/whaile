
import { useState, useEffect } from 'react';
import { calculateLendingTotals } from '@/services/crypto/lending/lendingService';
import { InsuranceTotals } from './types/insuranceTypes';

export function useTotals() {
  const [totals, setTotals] = useState<InsuranceTotals>({ totalLent: 0, totalBorrowed: 0 });
  
  // Calculate totals on mount
  useEffect(() => {
    const { totalLent, totalBorrowed } = calculateLendingTotals();
    setTotals({ totalLent, totalBorrowed });
  }, []);
  
  return totals;
}

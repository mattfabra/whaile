
import { useState, useEffect } from 'react';
import { LendingPosition } from "@/types/wallet";
import { loadLendingPositions } from '@/services/crypto/lending';

export function useLendingState() {
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>([]);
  const [loading, setLoading] = useState(false);

  // Load positions from localStorage
  useEffect(() => {
    const loadPositions = () => {
      const lendingData = loadLendingPositions();
      setLendingPositions(lendingData);
    };
    
    loadPositions();
    
    // Listen for portfolio updates
    const handlePortfolioUpdate = () => {
      loadPositions();
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate);
    };
  }, []);

  return {
    lendingPositions,
    setLendingPositions,
    loading,
    setLoading
  };
}

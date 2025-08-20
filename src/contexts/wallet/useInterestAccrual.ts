
import { useEffect, useRef } from 'react';
import { StakingPosition, LendingPosition, BorrowingPosition } from '@/types/wallet';

export const useInterestAccrual = (
  setStakingPositions: React.Dispatch<React.SetStateAction<StakingPosition[]>>,
  setLendingPositions: React.Dispatch<React.SetStateAction<LendingPosition[]>>,
  setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>
) => {
  // Use refs to avoid unnecessary recalculations
  const intervalIdRef = useRef<number | null>(null);
  
  // Optimize interest calculations by calculating once per minute instead of every render
  useEffect(() => {
    // Clear any existing interval when component remounts
    if (intervalIdRef.current) {
      window.clearInterval(intervalIdRef.current);
    }
    
    // Only calculate interest every 60 seconds to reduce CPU load
    intervalIdRef.current = window.setInterval(() => {
      // Staking rewards - batch updates to minimize UI updates
      setStakingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyRewardRate = position.apy / 365 / 100;
          const newRewards = position.amount * dailyRewardRate * daysSinceStart - position.rewards;
          
          return {
            ...position,
            rewards: position.rewards + newRewards
          };
        })
      );
      
      // Lending interest
      setLendingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyInterestRate = position.apy / 365 / 100;
          const totalInterest = position.amount * dailyInterestRate * daysSinceStart;
          
          return {
            ...position,
            interest: Math.max(0, totalInterest) // Ensure interest is never negative
          };
        })
      );
      
      // Borrowing interest
      setBorrowingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyInterestRate = position.apr / 365 / 100;
          const totalInterest = position.amount * dailyInterestRate * daysSinceStart;
          
          return {
            ...position,
            interest: Math.max(0, totalInterest) // Ensure interest is never negative
          };
        })
      );
    }, 60000); // Update every minute
    
    return () => {
      if (intervalIdRef.current) {
        window.clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [setStakingPositions, setLendingPositions, setBorrowingPositions]);
};

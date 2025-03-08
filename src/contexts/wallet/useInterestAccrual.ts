
import { useEffect } from 'react';
import { StakingPosition, LendingPosition, BorrowingPosition } from '@/types/wallet';

export const useInterestAccrual = (
  setStakingPositions: React.Dispatch<React.SetStateAction<StakingPosition[]>>,
  setLendingPositions: React.Dispatch<React.SetStateAction<LendingPosition[]>>,
  setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>
) => {
  // Simulate interests and rewards accrual
  useEffect(() => {
    const interval = setInterval(() => {
      // Staking rewards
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
          const newInterest = position.amount * dailyInterestRate * daysSinceStart - position.interest;
          
          return {
            ...position,
            interest: position.interest + newInterest
          };
        })
      );
      
      // Borrowing interest
      setBorrowingPositions(positions => 
        positions.map(position => {
          const daysSinceStart = (Date.now() - new Date(position.startDate).getTime()) / (1000 * 60 * 60 * 24);
          const dailyInterestRate = position.apr / 365 / 100;
          const newInterest = position.amount * dailyInterestRate * daysSinceStart - position.interest;
          
          return {
            ...position,
            interest: position.interest + newInterest
          };
        })
      );
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, [setStakingPositions, setLendingPositions, setBorrowingPositions]);
};

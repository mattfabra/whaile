
import { useEffect, useRef } from 'react';
import { StakingPosition, LendingPosition, BorrowingPosition } from '@/types/wallet';
import { stakingConfig } from '@/components/staking/config';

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
          // Encontrar a taxa diária correspondente ao ativo
          const poolInfo = stakingConfig.stakingPools.find(pool => pool.symbol === position.asset);
          const dailyRate = poolInfo?.dailyRate || position.apy / 365 / 100;
          
          // Calcular recompensas com base no tempo decorrido desde o início
          const startDate = new Date(position.startDate);
          const currentDate = new Date();
          const daysSinceStart = (currentDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
          
          // Calcular novas recompensas baseadas na taxa diária e no valor em staking
          // Para simulação precisa de juros compostos, usaria:
          // const totalAccrued = position.amount * (Math.pow(1 + dailyRate, daysSinceStart) - 1);
          // mas para simplificar a visualização, usamos um cálculo linear:
          const newRewards = position.amount * dailyRate * daysSinceStart - position.rewards;
          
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
    
    return () => {
      if (intervalIdRef.current) {
        window.clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [setStakingPositions, setLendingPositions, setBorrowingPositions]);
};

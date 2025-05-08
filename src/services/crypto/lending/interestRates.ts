
import { LendingPosition, BorrowingPosition } from "@/types/wallet";

// Simula taxas de juros dinâmicas com base na utilização do pool
export const getDynamicInterestRate = (
  asset: string,
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { lendingApy: number; borrowingApr: number } => {
  // Calculate the total lent and borrowed amounts
  const totalLent = lendingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  const totalBorrowed = borrowingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  // Calculate the utilization rate (0-1)
  const utilizationRate = totalLent > 0 ? Math.min(totalBorrowed / totalLent, 1) : 0;
  
  // Model of interest rate:
  // - Base rate: 1-5%
  // - Variable rate: increases with pool utilization
  const baseRate = asset === 'USDT' || asset === 'USDC' ? 0.02 : 0.01; // 1-2% base
  
  // For lending (borrowing)
  // The rate varies from 1-10% for non-stables and 2-15% for stables
  let lendingRate = baseRate + (utilizationRate * 0.09); // 1-10%
  if (asset === 'USDT' || asset === 'USDC') {
    lendingRate = baseRate + (utilizationRate * 0.13); // 2-15%
  }
  
  // For borrowing
  // The rate is typically higher than the lending rate
  const borrowingRate = lendingRate * 1.3; // 30% higher than the lending rate
  
  return {
    lendingApy: lendingRate * 100, // Convert to percentage
    borrowingApr: borrowingRate * 100 // Convert to percentage
  };
};

// Calculate estimated APY for an asset
export const getEstimatedApy = (
  asset: string,
  lendingPositions: LendingPosition[] = [],
  borrowingPositions: BorrowingPosition[] = []
): number => {
  return getDynamicInterestRate(asset, lendingPositions, borrowingPositions).lendingApy;
};

// Calculate estimated APR for an asset
export const getEstimatedApr = (
  asset: string,
  lendingPositions: LendingPosition[] = [],
  borrowingPositions: BorrowingPosition[] = []
): number => {
  return getDynamicInterestRate(asset, lendingPositions, borrowingPositions).borrowingApr;
};

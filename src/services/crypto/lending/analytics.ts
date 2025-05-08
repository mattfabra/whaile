
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { CryptoPrice } from "../types";
import { 
  calculateHealthFactor, 
  calculateCurrentLTV 
} from "../ltvService";

// Get health factors for all borrowing positions
export const getHealthFactors = (
  borrowingPositions: BorrowingPosition[],
  prices: CryptoPrice[]
): { id: string; healthFactor: number; ltv: number; status: 'safe' | 'warning' | 'danger' }[] => {
  return borrowingPositions.map(position => {
    const healthFactor = calculateHealthFactor(position, prices);
    const ltv = calculateCurrentLTV(position, prices);
    
    let status: 'safe' | 'warning' | 'danger' = 'safe';
    if (healthFactor < 1.1) status = 'danger';
    else if (healthFactor < 1.5) status = 'warning';
    
    return {
      id: position.id,
      healthFactor,
      ltv: ltv * 100, // Convert to percentage
      status
    };
  });
};

// Get summary of lending and borrowing activity
export const getLendingBorrowingSummary = (
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[],
  prices: CryptoPrice[]
): {
  totalSupplied: number;
  totalBorrowed: number;
  netApy: number;
  healthWarning: boolean;
} => {
  // Calculate total values in USD
  let totalSuppliedValue = 0;
  let totalInterestEarned = 0;
  
  lendingPositions.forEach(position => {
    const price = prices.find(p => p.symbol === position.asset)?.price || 1;
    totalSuppliedValue += position.amount * price;
    totalInterestEarned += position.interest * price;
  });
  
  let totalBorrowedValue = 0;
  let totalInterestPaid = 0;
  let hasRiskyPosition = false;
  
  borrowingPositions.forEach(position => {
    const price = prices.find(p => p.symbol === position.asset)?.price || 1;
    totalBorrowedValue += position.amount * price;
    totalInterestPaid += position.interest * price;
    
    // Check if any position is risky
    if (calculateHealthFactor(position, prices) < 1.5) {
      hasRiskyPosition = true;
    }
  });
  
  // Calculate net APY
  let netApy = 0;
  if (totalSuppliedValue > 0) {
    const annualInterestEarned = totalInterestEarned * (365 / 30); // Estimate annual based on ~30 days
    netApy = (annualInterestEarned / totalSuppliedValue) * 100;
  }
  
  return {
    totalSupplied: totalSuppliedValue,
    totalBorrowed: totalBorrowedValue,
    netApy,
    healthWarning: hasRiskyPosition
  };
};

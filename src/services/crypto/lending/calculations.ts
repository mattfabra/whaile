
import { loadLendingPositions, loadBorrowingPositions } from "./storage";
import { TOKEN_LENDING_RATES, DEFAULT_RATE, TOKEN_LIQUIDITY } from "./constants";
import { LendingPosition } from "@/types/wallet";

// Calculate pool utilization rate
export const calculatePoolUtilization = (symbol: string): number => {
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  // Calculate total supplied and borrowed for this token
  const totalSupplied = lendingPositions
    .filter(p => p.asset && p.asset === symbol)
    .reduce((sum, p) => sum + p.amount, 0);
  
  const totalBorrowed = borrowingPositions
    .filter(p => p.asset && p.asset === symbol)
    .reduce((sum, p) => sum + p.amount, 0);
  
  // Calculate utilization rate (0-1)
  return totalSupplied > 0 ? Math.min(totalBorrowed / totalSupplied, 0.9) : 0;
};

// Get APY for a specific token based on pool utilization
export const getTokenAPY = (symbol: string): number => {
  const tokenUpper = symbol.toUpperCase();
  const baseRate = TOKEN_LENDING_RATES[tokenUpper]?.apy || DEFAULT_RATE.apy;
  
  // Calculate utilization-based APY adjustment
  const utilization = calculatePoolUtilization(tokenUpper);
  
  // Apply utilization curve: higher utilization = higher APY
  // This creates a dynamic APY that rises as more of the pool is utilized
  const utilizationBonus = utilization * 10; // Up to 10% bonus for 100% utilization
  
  return Number((baseRate + utilizationBonus).toFixed(2));
};

// Get APR for a specific token
export const getTokenAPR = (symbol: string): number => {
  const tokenUpper = symbol.toUpperCase();
  const baseRate = TOKEN_LENDING_RATES[tokenUpper]?.apr || DEFAULT_RATE.apr;
  
  // Calculate utilization-based APR adjustment
  const utilization = calculatePoolUtilization(tokenUpper);
  const utilizationBonus = utilization * 12; // Up to 12% bonus for 100% utilization
  
  return Number((baseRate + utilizationBonus).toFixed(2));
};

// Get available liquidity for a token with detailed logging
export const getTokenLiquidity = (symbol: string): number => {
  const tokenUpper = symbol.toUpperCase();
  const baseLiquidity = TOKEN_LIQUIDITY[tokenUpper] || 500000; // Default $500k liquidity
  
  // Calculate current pool usage
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  // Filter out positions with invalid asset data and log warnings
  const validLendingPositions = lendingPositions.filter(p => {
    if (!p.asset) {
      console.warn("⚠️ [LIQUIDITY] Invalid lending position with undefined asset:", p);
      return false;
    }
    return true;
  });
  
  const validBorrowingPositions = borrowingPositions.filter(p => {
    if (!p.asset) {
      console.warn("⚠️ [LIQUIDITY] Invalid borrowing position with undefined asset:", p);
      return false;
    }
    return true;
  });

  const totalLent = validLendingPositions
    .filter(p => p.asset.toUpperCase() === tokenUpper)
    .reduce((sum, p) => sum + p.amount, 0);
  
  const totalBorrowed = validBorrowingPositions
    .filter(p => p.asset.toUpperCase() === tokenUpper)
    .reduce((sum, p) => sum + p.amount, 0);
  
  // Available liquidity = base pool - currently lent + borrowed back
  const availableLiquidity = baseLiquidity - totalLent + totalBorrowed;
  
  console.log("💧 [LIQUIDITY] Token liquidity calculation:", {
    token: tokenUpper,
    baseLiquidity,
    totalLent,
    totalBorrowed,
    availableLiquidity,
    utilizationRate: totalLent > 0 ? (totalBorrowed / totalLent * 100).toFixed(2) + "%" : "0%"
  });
  
  return Math.max(availableLiquidity, 0);
};

// Calculate projected earnings using simple interest formula
export const calculateProjectedEarnings = (
  amount: number, 
  apy: number, 
  days: number = 365
): number => {
  // Simple interest formula: Principal * Rate * Time
  // Where rate is annual rate (APY) and time is in years (days/365)
  const apyDecimal = apy / 100;
  const timeInYears = days / 365;
  
  // Calculate simple interest
  const interest = amount * apyDecimal * timeInYears;
  
  return interest;
};

// Calculate projected cost for borrowing
export const calculateProjectedCost = (
  amount: number, 
  apr: number, 
  days: number = 365
): number => {
  // Simple interest formula for borrowing
  const aprDecimal = apr / 100;
  const timeInYears = days / 365;
  
  // Calculate simple interest for borrowing
  const interest = amount * aprDecimal * timeInYears;
  
  return interest;
};

// Calculate accumulated interest for a lending position
export const calculateAccumulatedInterest = (position: LendingPosition): number => {
  const startDate = new Date(position.startDate);
  const now = new Date();
  const daysElapsed = (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
  
  // Daily interest rate based on APY
  const dailyRate = Math.pow(1 + position.apy / 100, 1/365) - 1;
  
  // Calculate interest using compound interest formula
  const interest = position.amount * Math.pow(1 + dailyRate, daysElapsed) - position.amount;
  
  return interest;
};

// Calculate total lending and borrowing amounts
export const calculateLendingTotals = () => {
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  // Filter out positions with invalid data
  const validLendingPositions = lendingPositions.filter(pos => {
    if (!pos.asset) {
      console.warn("⚠️ [TOTALS] Invalid lending position with undefined asset:", pos);
      return false;
    }
    return true;
  });
  
  const validBorrowingPositions = borrowingPositions.filter(pos => {
    if (!pos.asset) {
      console.warn("⚠️ [TOTALS] Invalid borrowing position with undefined asset:", pos);
      return false;
    }
    return true;
  });
  
  const totalLent = validLendingPositions.reduce((total, pos) => total + pos.amount, 0);
  const totalBorrowed = validBorrowingPositions.reduce((total, pos) => total + pos.amount, 0);
  
  return {
    totalLent,
    totalBorrowed
  };
};

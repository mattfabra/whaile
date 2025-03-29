
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { CryptoPrice } from "./types";
import { 
  calculateHealthFactor, 
  calculateCurrentLTV, 
  getDynamicInterestRate 
} from "./ltvService";

// Keys for localStorage
const LENDING_POSITIONS_STORAGE_KEY = 'whale_lending_positions';
const BORROWING_POSITIONS_STORAGE_KEY = 'whale_borrowing_positions';

// Load lending positions from localStorage
export const loadLendingPositions = (): LendingPosition[] => {
  try {
    const storedPositions = localStorage.getItem(LENDING_POSITIONS_STORAGE_KEY);
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error("Error loading lending positions:", error);
  }
  return [];
};

// Save lending positions to localStorage
export const saveLendingPositions = (positions: LendingPosition[]): void => {
  try {
    localStorage.setItem(LENDING_POSITIONS_STORAGE_KEY, JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving lending positions:", error);
  }
};

// Load borrowing positions from localStorage
export const loadBorrowingPositions = (): BorrowingPosition[] => {
  try {
    const storedPositions = localStorage.getItem(BORROWING_POSITIONS_STORAGE_KEY);
    if (storedPositions) {
      return JSON.parse(storedPositions);
    }
  } catch (error) {
    console.error("Error loading borrowing positions:", error);
  }
  return [];
};

// Save borrowing positions to localStorage
export const saveBorrowingPositions = (positions: BorrowingPosition[]): void => {
  try {
    localStorage.setItem(BORROWING_POSITIONS_STORAGE_KEY, JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving borrowing positions:", error);
  }
};

// Get available lending markets with dynamic rates
export const getAvailableLendingMarkets = (
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { asset: string; apy: number; liquidity: number; utilized: number }[] => {
  const supportedAssets = ['ETH', 'USDT', 'BTC', 'SOL', 'USDC'];
  
  return supportedAssets.map(asset => {
    const { lendingApy } = getDynamicInterestRate(asset, lendingPositions, borrowingPositions);
    
    // Calculate total liquidity and utilization
    const totalLent = lendingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const totalBorrowed = borrowingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const utilizedPercentage = totalLent > 0 ? (totalBorrowed / totalLent) * 100 : 0;
    
    // Add some fake liquidity for presentation purposes
    const fakeLiquidity = {
      'ETH': 240,
      'USDT': 500000,
      'BTC': 18,
      'SOL': 15000,
      'USDC': 450000
    }[asset] || 1000;
    
    const totalLiquidity = fakeLiquidity + totalLent;
    
    return {
      asset,
      apy: lendingApy,
      liquidity: totalLiquidity,
      utilized: utilizedPercentage
    };
  });
};

// Get available borrowing markets with dynamic rates
export const getAvailableBorrowingMarkets = (
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { asset: string; apr: number; available: number }[] => {
  const supportedAssets = ['ETH', 'USDT', 'BTC', 'SOL', 'USDC'];
  
  return supportedAssets.map(asset => {
    const { borrowingApr } = getDynamicInterestRate(asset, lendingPositions, borrowingPositions);
    
    // Calculate total liquidity and utilization
    const totalLent = lendingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const totalBorrowed = borrowingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    // Add some fake liquidity for presentation purposes
    const fakeLiquidity = {
      'ETH': 240,
      'USDT': 500000,
      'BTC': 18,
      'SOL': 15000,
      'USDC': 450000
    }[asset] || 1000;
    
    const totalLiquidity = fakeLiquidity + totalLent;
    const available = Math.max(0, totalLiquidity - totalBorrowed);
    
    return {
      asset,
      apr: borrowingApr,
      available
    };
  });
};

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

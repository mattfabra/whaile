import { v4 as uuidv4 } from 'uuid';
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { getDynamicInterestRate } from "@/services/crypto/ltvService";

// Local storage keys
const LENDING_POSITIONS_KEY = "whAiLe_lending_positions";
const BORROWING_POSITIONS_KEY = "whAiLe_borrowing_positions";

// APY/APR data for various tokens (in percentage)
export const TOKEN_LENDING_RATES = {
  BTC: { apy: 3.5, apr: 5.2 },
  ETH: { apy: 4.2, apr: 6.1 },
  USDT: { apy: 8.5, apr: 10.2 },
  SOL: { apy: 5.8, apr: 7.5 },
  BNB: { apy: 4.5, apr: 6.8 },
  XRP: { apy: 3.8, apr: 5.9 },
  ADA: { apy: 4.0, apr: 6.3 },
  DOGE: { apy: 2.5, apr: 4.8 },
  DOT: { apy: 7.2, apr: 9.5 },
  MATIC: { apy: 6.5, apr: 8.7 },
};

// Default APY/APR for tokens not in the list
const DEFAULT_RATE = { apy: 4.0, apr: 6.0 };

// Token liquidity information (simulated pool sizes in USD)
export const TOKEN_LIQUIDITY = {
  BTC: 5000000,
  ETH: 7000000,
  USDT: 10000000,
  SOL: 2000000,
  BNB: 3000000,
  XRP: 1500000,
  ADA: 1200000,
  DOGE: 800000,
  DOT: 1000000,
  MATIC: 900000,
};

// Save lending positions to local storage
export const saveLendingPositions = (positions: LendingPosition[]): void => {
  localStorage.setItem(LENDING_POSITIONS_KEY, JSON.stringify(positions));
};

// Load lending positions from local storage
export const loadLendingPositions = (): LendingPosition[] => {
  const positions = localStorage.getItem(LENDING_POSITIONS_KEY);
  return positions ? JSON.parse(positions) : [];
};

// Save borrowing positions to local storage
export const saveBorrowingPositions = (positions: BorrowingPosition[]): void => {
  localStorage.setItem(BORROWING_POSITIONS_KEY, JSON.stringify(positions));
};

// Load borrowing positions from local storage
export const loadBorrowingPositions = (): BorrowingPosition[] => {
  const positions = localStorage.getItem(BORROWING_POSITIONS_KEY);
  return positions ? JSON.parse(positions) : [];
};

// Calculate pool utilization rate
export const calculatePoolUtilization = (symbol: string): number => {
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  // Calculate total supplied and borrowed for this token
  const totalSupplied = lendingPositions
    .filter(p => p.asset === symbol)
    .reduce((sum, p) => sum + p.amount, 0);
  
  const totalBorrowed = borrowingPositions
    .filter(p => p.asset === symbol)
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

// Get available liquidity for a token
export const getTokenLiquidity = (symbol: string): number => {
  const tokenUpper = symbol.toUpperCase();
  return TOKEN_LIQUIDITY[tokenUpper] || 500000; // Default $500k liquidity
};

// Calculate projected earnings for different time periods
export const calculateProjectedEarnings = (
  amount: number, 
  apy: number, 
  days: number = 365
): number => {
  // Convert APY to decimal and calculate daily interest
  const apyDecimal = apy / 100;
  const dailyRate = Math.pow(1 + apyDecimal, 1/365) - 1;
  
  // Compound daily for the specified number of days
  const projectedAmount = amount * Math.pow(1 + dailyRate, days);
  
  // Return just the interest earned
  return projectedAmount - amount;
};

// Calculate projected cost for borrowing
export const calculateProjectedCost = (
  amount: number, 
  apr: number, 
  days: number = 365
): number => {
  // Convert APR to decimal and calculate daily rate
  const aprDecimal = apr / 100;
  const dailyRate = aprDecimal / 365;
  
  // Compound daily for the specified number of days
  const projectedCost = amount * (1 + dailyRate * days) - amount;
  
  return projectedCost;
};

// Create a new lending position
export const createLendingPosition = (
  asset: string, 
  amount: number, 
  apy: number
): LendingPosition => {
  const currentPositions = loadLendingPositions();
  
  const newPosition: LendingPosition = {
    id: uuidv4(),
    asset,
    amount,
    apy,
    startDate: new Date().toISOString(),
    interest: 0,
  };
  
  const updatedPositions = [newPosition, ...currentPositions];
  saveLendingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-created' }
  }));
  
  return newPosition;
};

// Create a new borrowing position
export const createBorrowingPosition = (
  asset: string, 
  amount: number, 
  apr: number,
  collateralAsset: string,
  collateralAmount: number,
  collateralValue: number
): BorrowingPosition => {
  const currentPositions = loadBorrowingPositions();
  
  const newPosition: BorrowingPosition = {
    id: uuidv4(),
    asset,
    amount,
    apr,
    startDate: new Date().toISOString(),
    interest: 0,
    collateral: {
      asset: collateralAsset,
      amount: collateralAmount,
      value: collateralValue
    }
  };
  
  const updatedPositions = [newPosition, ...currentPositions];
  saveBorrowingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'borrowing-position-created' }
  }));
  
  return newPosition;
};

// Withdraw from a lending position
export const withdrawLendingPosition = (
  id: string, 
  amount: number
): { success: boolean, newPosition?: LendingPosition, removedPosition?: boolean } => {
  const positions = loadLendingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    return { success: false };
  }
  
  const position = positions[positionIndex];
  
  // Check if withdrawal amount is valid
  if (amount > position.amount + position.interest) {
    return { success: false };
  }
  
  // Check if there's enough liquidity in the pool
  const tokenSymbol = position.asset;
  const poolLiquidity = getTokenLiquidity(tokenSymbol);
  
  // Simplified liquidity check (in a real system this would be more complex)
  if (amount > poolLiquidity * 0.1) { // Limiting withdrawals to 10% of pool
    return { success: false };
  }
  
  let updatedPositions: LendingPosition[];
  let removedPosition = false;
  
  // If withdrawing all, remove the position
  if (amount >= position.amount + position.interest) {
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial withdrawal, update the position
    const updatedPosition = {
      ...position,
      amount: position.amount + position.interest - amount
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveLendingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-updated' }
  }));
  
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
};

// Repay a borrowing position
export const repayBorrowingPosition = (
  id: string, 
  amount: number
): { success: boolean, newPosition?: BorrowingPosition, removedPosition?: boolean } => {
  const positions = loadBorrowingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    return { success: false };
  }
  
  const position = positions[positionIndex];
  
  // Check if repayment amount is valid
  if (amount > position.amount) {
    return { success: false };
  }
  
  let updatedPositions: BorrowingPosition[];
  let removedPosition = false;
  
  // If repaying all, remove the position
  if (amount === position.amount) {
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial repayment, update the position
    const updatedPosition = {
      ...position,
      amount: position.amount - amount
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveBorrowingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'borrowing-position-updated' }
  }));
  
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
};

// Calculate total lending and borrowing amounts
export const calculateLendingTotals = () => {
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  const totalLent = lendingPositions.reduce((total, pos) => total + pos.amount, 0);
  const totalBorrowed = borrowingPositions.reduce((total, pos) => total + pos.amount, 0);
  
  return {
    totalLent,
    totalBorrowed
  };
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

// Update interest for all lending positions
export const updateAllLendingInterest = () => {
  const positions = loadLendingPositions();
  
  const updatedPositions = positions.map(position => {
    const interest = calculateAccumulatedInterest(position);
    return { ...position, interest };
  });
  
  saveLendingPositions(updatedPositions);
  
  return updatedPositions;
};

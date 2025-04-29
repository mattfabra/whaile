
import { StakingPosition } from "@/types/wallet";

// Constants
const SECONDS_IN_YEAR = 31536000; // 365 days in seconds
const SECONDS_IN_DAY = 86400;     // 24 hours in seconds

/**
 * Calculate accrued rewards for a staking position based on time elapsed
 * @param position StakingPosition to calculate rewards for
 * @param useCompounding Whether to apply compound interest calculations
 * @returns Updated rewards amount
 */
export const calculateStakingRewards = (
  position: StakingPosition,
  useCompounding: boolean = false
): number => {
  const startDate = new Date(position.startDate);
  const currentDate = new Date();
  
  // Calculate time elapsed in seconds
  const timeElapsedSeconds = (currentDate.getTime() - startDate.getTime()) / 1000;
  
  // Calculate APY as a decimal (e.g., 5% -> 0.05)
  const apyDecimal = position.apy / 100;
  
  let rewards: number;
  
  if (useCompounding) {
    // Use compound interest formula: P * ((1 + r)^t - 1)
    // where P is principal, r is rate per year, t is time in years
    const timeInYears = timeElapsedSeconds / SECONDS_IN_YEAR;
    rewards = position.amount * (Math.pow(1 + apyDecimal, timeInYears) - 1);
  } else {
    // Use simple interest formula: P * r * t
    // where P is principal, r is rate per year, t is time in years
    rewards = position.amount * apyDecimal * (timeElapsedSeconds / SECONDS_IN_YEAR);
  }
  
  // Cap rewards at a reasonable maximum (prevent unrealistic values)
  const maxAnnualReward = position.amount * (apyDecimal * 2);
  return Math.min(rewards, maxAnnualReward);
};

/**
 * Format crypto numbers according to the required format (10.000 instead of 10,000.00)
 * @param amount Number to format
 * @param decimals Number of decimal places (default 3)
 * @returns Formatted string with dot as thousands separator
 */
export const formatStakingNumber = (amount: number, decimals: number = 3): string => {
  if (amount === 0) return "0";
  
  // Convert to string with specified decimal places
  let numStr = amount.toFixed(decimals);
  
  // Split the number into integer and decimal parts
  const parts = numStr.split('.');
  
  // Add thousands separator (dot) to the integer part
  let integerPart = parts[0];
  const integerWithSeparators = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  
  // Combine with decimal part if it exists
  if (parts.length > 1) {
    return `${integerWithSeparators},${parts[1]}`;
  }
  
  return integerWithSeparators;
};

/**
 * Calculate projected earnings for a staking position over a specific time period
 * @param amount Amount of tokens staked
 * @param apy APY percentage
 * @param days Number of days to project (default 365)
 * @param useCompounding Whether to use compound interest
 * @returns Projected earnings
 */
export const calculateProjectedEarnings = (
  amount: number,
  apy: number,
  days: number = 365,
  useCompounding: boolean = false
): number => {
  const apyDecimal = apy / 100;
  const timeInYears = days / 365;
  
  if (useCompounding) {
    // Compound interest formula
    return amount * (Math.pow(1 + apyDecimal, timeInYears) - 1);
  } else {
    // Simple interest formula
    return amount * apyDecimal * timeInYears;
  }
};

/**
 * Update rewards for all staking positions
 * @param positions Array of staking positions
 * @returns Updated staking positions with calculated rewards
 */
export const updateAllStakingRewards = (positions: StakingPosition[]): StakingPosition[] => {
  if (!positions || positions.length === 0) return [];
  
  return positions.map(position => ({
    ...position,
    rewards: calculateStakingRewards(position)
  }));
};

/**
 * Get dynamic APY based on market conditions and staked amount
 * This is a placeholder - in a real app, this would query an API or blockchain
 * @param symbol Asset symbol
 * @param amount Amount to stake
 * @returns Current APY
 */
export const getDynamicApy = (symbol: string, amount: number = 0): number => {
  // Base APY values - this would come from an API in a real application
  const baseApyRates: Record<string, number> = {
    BTC: 4.5,
    ETH: 5.2,
    SOL: 7.8,
    AVAX: 9.2,
    DOT: 12.0,
    ADA: 5.5,
    MATIC: 8.5,
    USDT: 3.0,
  };
  
  // Default APY if symbol not found
  const defaultApy = 5.0;
  
  // Get base APY for the symbol
  const baseApy = baseApyRates[symbol.toUpperCase()] || defaultApy;
  
  // Apply slight adjustments based on amount (larger amounts get slightly lower APY)
  let adjustedApy = baseApy;
  if (amount > 10000) {
    adjustedApy = baseApy * 0.95; // 5% reduction for large amounts
  } else if (amount > 1000) {
    adjustedApy = baseApy * 0.98; // 2% reduction for medium amounts
  }
  
  return adjustedApy;
};

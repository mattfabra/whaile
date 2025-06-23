
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Enhanced decimal precision utilities for financial calculations
export function isEqualWithTolerance(a: number, b: number, tolerance: number = 1e-6): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function hasEnoughBalance(availableBalance: number, requiredAmount: number, tolerance: number = 1e-6): boolean {
  const hasBalance = availableBalance >= requiredAmount - tolerance;
  console.log("💰 [BALANCE CHECK] Enhanced validation:", {
    availableBalance: formatDecimal(availableBalance),
    requiredAmount: formatDecimal(requiredAmount),
    difference: formatDecimal(availableBalance - requiredAmount),
    tolerance,
    hasBalance
  });
  return hasBalance;
}

// Enhanced function for lending operations with consistent tolerance and detailed logging
export function hasEnoughBalanceForLending(availableBalance: number, requiredAmount: number): boolean {
  const tolerance = 1e-6; // Consistent tolerance for all lending operations
  const difference = availableBalance - requiredAmount;
  const hasBalance = difference >= -tolerance; // Allow small negative differences within tolerance
  
  console.log("🏦 [LENDING BALANCE] Enhanced validation:", {
    availableBalance: formatDecimal(availableBalance),
    requiredAmount: formatDecimal(requiredAmount),
    difference: formatDecimal(difference),
    tolerance,
    hasBalance,
    withinTolerance: Math.abs(difference) <= tolerance
  });
  
  return hasBalance;
}

export function formatDecimal(amount: number, decimals: number = 6): string {
  return amount.toFixed(decimals);
}

// Re-export the new crypto balance formatting for convenience
export { formatCryptoBalance, formatCryptoBalanceSimple } from "@/utils/cryptoFormatters";

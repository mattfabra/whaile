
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

// Decimal precision utilities for financial calculations
export function isEqualWithTolerance(a: number, b: number, tolerance: number = 1e-6): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function hasEnoughBalance(availableBalance: number, requiredAmount: number, tolerance: number = 1e-6): boolean {
  return availableBalance >= requiredAmount - tolerance;
}

// Specialized function for lending operations with higher tolerance
export function hasEnoughBalanceForLending(availableBalance: number, requiredAmount: number): boolean {
  const tolerance = 1e-6; // Allow up to 0.000001 difference for lending operations
  return availableBalance >= requiredAmount - tolerance;
}

export function formatDecimal(amount: number, decimals: number = 6): string {
  return amount.toFixed(decimals);
}

// Re-export the new crypto balance formatting for convenience
export { formatCryptoBalance, formatCryptoBalanceSimple } from "@/utils/cryptoFormatters";


import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { validateFinancialBalance, FINANCIAL_TOLERANCE } from "@/utils/financialValidation";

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
export function isEqualWithTolerance(a: number, b: number, tolerance: number = FINANCIAL_TOLERANCE): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function hasEnoughBalance(availableBalance: number, requiredAmount: number, tolerance: number = FINANCIAL_TOLERANCE): boolean {
  const validation = validateFinancialBalance(availableBalance, requiredAmount, "general_balance");
  return validation.isValid;
}

// Enhanced function for lending operations with centralized validation
export function hasEnoughBalanceForLending(availableBalance: number, requiredAmount: number): boolean {
  const validation = validateFinancialBalance(availableBalance, requiredAmount, "lending_balance");
  return validation.isValid;
}

export function formatDecimal(amount: number, decimals: number = 6): string {
  return amount.toFixed(decimals);
}

// Re-export the new crypto balance formatting for convenience
export { formatCryptoBalance, formatCryptoBalanceSimple } from "@/utils/cryptoFormatters";

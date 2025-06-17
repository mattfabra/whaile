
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
export function isEqualWithTolerance(a: number, b: number, tolerance: number = 1e-8): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function hasEnoughBalance(availableBalance: number, requiredAmount: number, tolerance: number = 1e-8): boolean {
  return availableBalance >= requiredAmount - tolerance;
}

export function formatDecimal(amount: number, decimals: number = 6): string {
  return amount.toFixed(decimals);
}

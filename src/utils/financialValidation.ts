
import { formatDecimal } from "@/lib/utils";

// Centralized tolerance for all financial operations
export const FINANCIAL_TOLERANCE = 1e-6;

/**
 * Centralized function for all financial balance validations
 * Ensures consistent tolerance handling across the entire application
 */
export function validateFinancialBalance(
  availableBalance: number,
  requiredAmount: number,
  context: string = "balance_check"
): {
  isValid: boolean;
  difference: number;
  withinTolerance: boolean;
  details: {
    available: string;
    required: string;
    difference: string;
    tolerance: number;
  };
} {
  const difference = availableBalance - requiredAmount;
  const withinTolerance = Math.abs(difference) <= FINANCIAL_TOLERANCE;
  const isValid = difference >= -FINANCIAL_TOLERANCE;

  const details = {
    available: formatDecimal(availableBalance),
    required: formatDecimal(requiredAmount),
    difference: formatDecimal(difference),
    tolerance: FINANCIAL_TOLERANCE
  };

  console.log(`💰 [FINANCIAL VALIDATION] ${context.toUpperCase()}:`, {
    ...details,
    isValid,
    withinTolerance,
    context
  });

  return {
    isValid,
    difference,
    withinTolerance,
    details
  };
}

/**
 * Enhanced error message generator for balance validation failures
 */
export function generateBalanceErrorMessage(
  asset: string,
  validation: ReturnType<typeof validateFinancialBalance>,
  showExactValues: boolean = false
): string {
  const { details, withinTolerance } = validation;
  
  if (withinTolerance) {
    return `Diferença mínima detectada (${details.difference} ${asset}). Operação permitida dentro da tolerância.`;
  }

  const baseMessage = `Saldo insuficiente. Disponível: ${details.available} ${asset}, Necessário: ${details.required} ${asset}`;
  
  if (showExactValues) {
    return `${baseMessage}. Diferença: ${details.difference} ${asset} (tolerância: ${details.tolerance})`;
  }
  
  return baseMessage;
}


import { formatDecimal } from "@/lib/utils";

// Increased tolerance for financial operations to handle micro-differences better
export const FINANCIAL_TOLERANCE = 1e-5; // Increased from 1e-6 to 1e-5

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
    context,
    rawAvailable: availableBalance,
    rawRequired: requiredAmount,
    rawDifference: difference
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

/**
 * Special validation for repayment operations that handles micro-precision issues
 */
export function validateRepaymentBalance(
  availableBalance: number,
  totalDebt: number,
  asset: string,
  context: string = "repayment_validation"
): {
  isValid: boolean;
  adjustedAmount: number;
  withinTolerance: boolean;
  message?: string;
} {
  const validation = validateFinancialBalance(availableBalance, totalDebt, context);
  
  console.log(`🔍 [REPAYMENT VALIDATION] ${context}:`, {
    asset,
    availableBalance: formatDecimal(availableBalance),
    totalDebt: formatDecimal(totalDebt),
    difference: formatDecimal(validation.difference),
    withinTolerance: validation.withinTolerance,
    isValid: validation.isValid
  });

  // If within tolerance but appears insufficient, allow the payment
  if (validation.withinTolerance && !validation.isValid) {
    console.log(`✅ [REPAYMENT VALIDATION] Allowing payment within tolerance for ${asset}`);
    return {
      isValid: true,
      adjustedAmount: Math.min(totalDebt, availableBalance),
      withinTolerance: true,
      message: `Pagamento autorizado com diferença mínima de ${formatDecimal(Math.abs(validation.difference))} ${asset}`
    };
  }

  return {
    isValid: validation.isValid,
    adjustedAmount: totalDebt,
    withinTolerance: validation.withinTolerance,
    message: validation.isValid ? undefined : generateBalanceErrorMessage(asset, validation, true)
  };
}

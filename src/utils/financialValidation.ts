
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
  
  // Fix: If balance is clearly sufficient (difference > tolerance), always allow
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
    rawDifference: difference,
    clearlyValid: difference > FINANCIAL_TOLERANCE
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
 * Enhanced repayment validation that properly handles sufficient balances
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
    isValid: validation.isValid,
    clearlyValid: validation.difference > FINANCIAL_TOLERANCE
  });

  // Enhanced logic: If balance is clearly sufficient, always allow
  if (validation.isValid) {
    // For clearly sufficient balances (difference > tolerance), no special handling needed
    if (validation.difference > FINANCIAL_TOLERANCE) {
      console.log(`✅ [REPAYMENT VALIDATION] Balance clearly sufficient for ${asset}`);
      return {
        isValid: true,
        adjustedAmount: totalDebt,
        withinTolerance: false,
        message: undefined
      };
    }
    
    // For balances within tolerance but still valid, allow with message
    if (validation.withinTolerance) {
      console.log(`✅ [REPAYMENT VALIDATION] Allowing payment within tolerance for ${asset}`);
      return {
        isValid: true,
        adjustedAmount: Math.min(totalDebt, availableBalance),
        withinTolerance: true,
        message: `Pagamento autorizado com diferença mínima de ${formatDecimal(Math.abs(validation.difference))} ${asset}`
      };
    }
  }

  // Only block if truly insufficient
  return {
    isValid: validation.isValid,
    adjustedAmount: totalDebt,
    withinTolerance: validation.withinTolerance,
    message: validation.isValid ? undefined : generateBalanceErrorMessage(asset, validation, true)
  };
}

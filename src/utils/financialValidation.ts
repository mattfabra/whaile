
// Enhanced financial validation with standardized tolerance and precision handling
export const FINANCIAL_TOLERANCE = 1e-8; // Ultra-precise tolerance for all financial operations
export const DISPLAY_PRECISION = 8; // Display precision for user-facing numbers
export const CALCULATION_PRECISION = 12; // Internal calculation precision

/**
 * Validates if a balance is sufficient for an operation with enhanced precision
 */
export function validateFinancialBalance(
  availableBalance: number, 
  requiredAmount: number, 
  operationId: string = "unknown"
): {
  isValid: boolean;
  withinTolerance: boolean;
  adjustedAmount: number;
  details: {
    available: string;
    required: string;
    difference: string;
  };
  message?: string;
} {
  console.log(`💰 [VALIDATION] ${operationId} - Balance check:`, {
    available: formatDecimal(availableBalance),
    required: formatDecimal(requiredAmount),
    tolerance: FINANCIAL_TOLERANCE
  });
  
  const difference = availableBalance - requiredAmount;
  const withinTolerance = Math.abs(difference) <= FINANCIAL_TOLERANCE;
  const isValid = difference >= -FINANCIAL_TOLERANCE;
  
  // For micro-precision cases, adjust the amount to available balance
  let adjustedAmount = requiredAmount;
  let message: string | undefined;
  
  if (difference < 0 && withinTolerance) {
    adjustedAmount = availableBalance;
    message = `Valor ajustado para ${formatDecimal(adjustedAmount)} devido à precisão numérica`;
    console.log(`🔧 [VALIDATION] ${operationId} - Micro-precision adjustment:`, {
      original: formatDecimal(requiredAmount),
      adjusted: formatDecimal(adjustedAmount),
      difference: formatDecimal(Math.abs(difference))
    });
  }
  
  const result = {
    isValid,
    withinTolerance,
    adjustedAmount,
    details: {
      available: formatDecimal(availableBalance),
      required: formatDecimal(requiredAmount),
      difference: formatDecimal(difference)
    },
    message
  };
  
  console.log(`✅ [VALIDATION] ${operationId} - Result:`, {
    isValid: result.isValid,
    withinTolerance: result.withinTolerance,
    adjustedAmount: formatDecimal(result.adjustedAmount)
  });
  
  return result;
}

/**
 * Enhanced validation specifically for repayment operations
 */
export function validateRepaymentBalance(
  availableBalance: number,
  repaymentAmount: number,
  asset: string,
  operationId: string = "repayment"
): {
  isValid: boolean;
  withinTolerance: boolean;
  adjustedAmount: number;
  message?: string;
} {
  console.log(`💳 [REPAYMENT VALIDATION] ${operationId}:`, {
    asset,
    available: formatDecimal(availableBalance),
    repayment: formatDecimal(repaymentAmount)
  });
  
  const baseValidation = validateFinancialBalance(availableBalance, repaymentAmount, operationId);
  
  // Enhanced repayment-specific logic
  if (!baseValidation.isValid && !baseValidation.withinTolerance) {
    return {
      isValid: false,
      withinTolerance: false,
      adjustedAmount: repaymentAmount,
      message: `Saldo insuficiente para pagar ${formatDecimal(repaymentAmount)} ${asset}. Disponível: ${formatDecimal(availableBalance)} ${asset}`
    };
  }
  
  return {
    isValid: baseValidation.isValid,
    withinTolerance: baseValidation.withinTolerance,
    adjustedAmount: baseValidation.adjustedAmount,
    message: baseValidation.message
  };
}

/**
 * Formats decimal numbers with consistent precision
 */
export function formatDecimal(value: number, precision: number = DISPLAY_PRECISION): string {
  if (Math.abs(value) < FINANCIAL_TOLERANCE) {
    return "0";
  }
  
  return value.toFixed(precision).replace(/\.?0+$/, '');
}

/**
 * Generates consistent error messages for balance validation failures
 */
export function generateBalanceErrorMessage(
  availableBalance: number,
  requiredAmount: number,
  asset: string,
  operation: string = "operação"
): string {
  const shortfall = requiredAmount - availableBalance;
  
  return `Saldo insuficiente para ${operation}. ` +
         `Necessário: ${formatDecimal(requiredAmount)} ${asset}, ` +
         `Disponível: ${formatDecimal(availableBalance)} ${asset}, ` +
         `Faltam: ${formatDecimal(shortfall)} ${asset}`;
}

/**
 * Checks if two financial values are equal within tolerance
 */
export function isFinanciallyEqual(value1: number, value2: number): boolean {
  return Math.abs(value1 - value2) <= FINANCIAL_TOLERANCE;
}

/**
 * Rounds a financial value to avoid floating point precision issues
 */
export function roundFinancial(value: number): number {
  return Math.round(value * (10 ** CALCULATION_PRECISION)) / (10 ** CALCULATION_PRECISION);
}

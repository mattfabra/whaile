
import { Asset, BorrowingPosition } from "@/types/wallet";
import { formatDecimal } from "@/lib/utils";
import { validateFinancialBalance, generateBalanceErrorMessage } from "@/utils/financialValidation";

export const validateRepaymentOperation = (
  positionId: string,
  amount: number,
  borrowingPositions: BorrowingPosition[],
  userAssets: Asset[]
): { valid: boolean; message?: string; position?: BorrowingPosition } => {
  console.log("🔍 [REPAYMENT VALIDATION] Starting enhanced validation:", { 
    positionId, 
    amount: formatDecimal(amount),
    timestamp: new Date().toISOString()
  });
  
  const position = borrowingPositions.find(p => p.id === positionId);
  if (!position) {
    console.error("❌ [REPAYMENT VALIDATION] Position not found:", positionId);
    return { valid: false, message: "Posição de empréstimo não encontrada" };
  }
  
  const totalDebt = position.amount + position.interest;
  console.log("💰 [REPAYMENT VALIDATION] Debt details:", {
    principal: formatDecimal(position.amount),
    interest: formatDecimal(position.interest),
    totalDebt: formatDecimal(totalDebt),
    paymentAmount: formatDecimal(amount)
  });
  
  // Enhanced debt validation using centralized system
  const debtValidation = validateFinancialBalance(totalDebt, amount, "debt_validation");
  if (!debtValidation.isValid && !debtValidation.withinTolerance) {
    console.error("❌ [REPAYMENT VALIDATION] Payment exceeds debt:", {
      amount: formatDecimal(amount),
      totalDebt: formatDecimal(totalDebt),
      excess: formatDecimal(amount - totalDebt)
    });
    return {
      valid: false,
      message: `Valor de pagamento excede a dívida total de ${formatDecimal(totalDebt)} ${position.asset}`
    };
  }
  
  // Enhanced balance validation using centralized system
  const userAsset = userAssets.find(a => a.symbol.toUpperCase() === position.asset.toUpperCase());
  const availableBalance = userAsset?.amount || 0;
  
  const balanceValidation = validateFinancialBalance(availableBalance, amount, "repayment_balance");
  
  if (!balanceValidation.isValid) {
    console.error("❌ [REPAYMENT VALIDATION] Insufficient balance:", {
      asset: position.asset,
      available: formatDecimal(availableBalance),
      required: formatDecimal(amount),
      shortfall: formatDecimal(amount - availableBalance),
      withinTolerance: balanceValidation.withinTolerance
    });
    
    // Generate enhanced error message with exact values when needed
    const errorMessage = generateBalanceErrorMessage(position.asset, balanceValidation, true);
    
    return {
      valid: false,
      message: errorMessage,
      position
    };
  }
  
  if (balanceValidation.withinTolerance && !balanceValidation.isValid) {
    console.log("✅ [REPAYMENT VALIDATION] Within tolerance, allowing payment");
  }
  
  console.log("✅ [REPAYMENT VALIDATION] Validation passed successfully");
  return { valid: true, position };
};

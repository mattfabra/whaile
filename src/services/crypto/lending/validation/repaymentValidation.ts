
import { Asset, BorrowingPosition } from "@/types/wallet";
import { formatDecimal } from "@/lib/utils";
import { validateRepaymentBalance, generateBalanceErrorMessage } from "@/utils/financialValidation";

export const validateRepaymentOperation = (
  positionId: string,
  amount: number,
  borrowingPositions: BorrowingPosition[],
  userAssets: Asset[]
): { valid: boolean; message?: string; position?: BorrowingPosition; adjustedAmount?: number } => {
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
  
  // Check if payment exceeds total debt (with tolerance)
  if (amount > totalDebt + 1e-5) { // Using same tolerance as financial validation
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
  
  // Enhanced balance validation using specialized repayment validation
  const userAsset = userAssets.find(a => a.symbol.toUpperCase() === position.asset.toUpperCase());
  const availableBalance = userAsset?.amount || 0;
  
  const repaymentValidation = validateRepaymentBalance(
    availableBalance, 
    amount, 
    position.asset, 
    "repayment_operation"
  );
  
  if (!repaymentValidation.isValid) {
    console.error("❌ [REPAYMENT VALIDATION] Insufficient balance:", {
      asset: position.asset,
      available: formatDecimal(availableBalance),
      required: formatDecimal(amount),
      shortfall: formatDecimal(amount - availableBalance),
      withinTolerance: repaymentValidation.withinTolerance,
      adjustedAmount: formatDecimal(repaymentValidation.adjustedAmount)
    });
    
    return {
      valid: false,
      message: repaymentValidation.message || `Saldo insuficiente de ${position.asset}`,
      position
    };
  }
  
  if (repaymentValidation.withinTolerance && repaymentValidation.message) {
    console.log("✅ [REPAYMENT VALIDATION] Payment accepted with tolerance adjustment");
  }
  
  console.log("✅ [REPAYMENT VALIDATION] Validation passed successfully");
  return { 
    valid: true, 
    position,
    adjustedAmount: repaymentValidation.adjustedAmount,
    message: repaymentValidation.message
  };
};


import { Asset, BorrowingPosition } from "@/types/wallet";
import { hasEnoughBalanceForLending, formatDecimal, isEqualWithTolerance } from "@/lib/utils";

export const validateRepaymentOperation = (
  positionId: string,
  amount: number,
  borrowingPositions: BorrowingPosition[],
  userAssets: Asset[]
): { valid: boolean; message?: string; position?: BorrowingPosition } => {
  console.log("🔍 [REPAYMENT VALIDATION] Starting validation:", { 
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
  
  // Enhanced debt validation with tolerance
  const tolerance = 1e-6;
  if (amount > totalDebt + tolerance) {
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
  
  // Enhanced balance validation for all currencies
  const userAsset = userAssets.find(a => a.symbol.toUpperCase() === position.asset.toUpperCase());
  const availableBalance = userAsset?.amount || 0;
  
  console.log("🔍 [REPAYMENT VALIDATION] Balance check details:", {
    asset: position.asset,
    userBalance: formatDecimal(availableBalance),
    requiredAmount: formatDecimal(amount),
    difference: formatDecimal(availableBalance - amount),
    tolerance
  });
  
  if (!userAsset || !hasEnoughBalanceForLending(availableBalance, amount)) {
    const shortfall = amount - availableBalance;
    console.error("❌ [REPAYMENT VALIDATION] Insufficient balance:", {
      asset: position.asset,
      available: formatDecimal(availableBalance),
      required: formatDecimal(amount),
      shortfall: formatDecimal(shortfall),
      isWithinTolerance: Math.abs(shortfall) <= tolerance
    });
    
    // Check if it's just a tolerance issue
    if (Math.abs(shortfall) <= tolerance) {
      console.log("✅ [REPAYMENT VALIDATION] Within tolerance, allowing payment");
      return { valid: true, position };
    }
    
    return {
      valid: false,
      message: `Saldo insuficiente. Você tem ${formatDecimal(availableBalance)} ${position.asset}, mas precisa de ${formatDecimal(amount)} ${position.asset}`,
      position
    };
  }
  
  console.log("✅ [REPAYMENT VALIDATION] Validation passed successfully");
  return { valid: true, position };
};

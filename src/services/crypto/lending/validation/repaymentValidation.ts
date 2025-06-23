
import { Asset, BorrowingPosition } from "@/types/wallet";
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

export const validateRepaymentOperation = (
  positionId: string,
  amount: number,
  borrowingPositions: BorrowingPosition[],
  userAssets: Asset[]
): { valid: boolean; message?: string; position?: BorrowingPosition } => {
  console.log("🔍 [VALIDATION] Validating repayment operation:", { positionId, amount: formatDecimal(amount) });
  
  const position = borrowingPositions.find(p => p.id === positionId);
  if (!position) {
    return { valid: false, message: "Posição de empréstimo não encontrada" };
  }
  
  const totalDebt = position.amount + position.interest;
  if (amount > totalDebt + 1e-6) { // Use higher tolerance for debt comparison
    return {
      valid: false,
      message: `Valor de pagamento excede a dívida total de ${formatDecimal(totalDebt)} ${position.asset}`
    };
  }
  
  // Check if user has enough asset to repay using enhanced tolerance for lending
  const userAsset = userAssets.find(a => a.symbol === position.asset);
  if (!userAsset || !hasEnoughBalanceForLending(userAsset.amount, amount)) {
    console.log("❌ [VALIDATION] Insufficient balance for repayment:", {
      userBalance: formatDecimal(userAsset?.amount || 0),
      requiredAmount: formatDecimal(amount),
      asset: position.asset,
      hasEnough: hasEnoughBalanceForLending(userAsset?.amount || 0, amount),
      difference: formatDecimal((userAsset?.amount || 0) - amount)
    });
    return {
      valid: false,
      message: `Saldo insuficiente. Você tem ${formatDecimal(userAsset?.amount || 0)} ${position.asset}, mas precisa de ${formatDecimal(amount)}`,
      position
    };
  }
  
  console.log("✅ [VALIDATION] Repayment operation valid");
  return { valid: true, position };
};

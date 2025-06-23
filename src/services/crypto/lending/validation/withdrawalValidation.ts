
import { LendingPosition } from "@/types/wallet";
import { formatDecimal } from "@/lib/utils";

export const validateWithdrawalOperation = (
  positionId: string,
  amount: number,
  lendingPositions: LendingPosition[]
): { valid: boolean; message?: string; position?: LendingPosition } => {
  console.log("🔍 [VALIDATION] Validating withdrawal operation:", { positionId, amount });
  
  const position = lendingPositions.find(p => p.id === positionId);
  if (!position) {
    return { valid: false, message: "Posição de empréstimo não encontrada" };
  }
  
  const totalAvailable = position.amount + position.interest;
  if (amount > totalAvailable + 1e-6) { // Use higher tolerance for withdrawal comparison
    return {
      valid: false,
      message: `Valor de resgate excede o disponível de ${formatDecimal(totalAvailable)} ${position.asset}`,
      position
    };
  }
  
  console.log("✅ [VALIDATION] Withdrawal operation valid");
  return { valid: true, position };
};


import { LendingPosition } from "@/types/wallet";
import { formatDecimal } from "@/lib/utils";
import { calculateAccumulatedInterest } from "../calculations";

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
  
  // Calculate real-time accumulated interest
  const currentInterest = calculateAccumulatedInterest(position);
  const totalAvailable = position.amount + currentInterest;
  
  if (amount > totalAvailable + 1e-5) { // Use higher tolerance for withdrawal comparison
    return {
      valid: false,
      message: `Valor de resgate (${formatDecimal(amount)} ${position.asset}) excede o disponível de ${formatDecimal(totalAvailable)} ${position.asset}`,
      position
    };
  }
  
  console.log("✅ [VALIDATION] Withdrawal operation valid");
  return { valid: true, position };
};

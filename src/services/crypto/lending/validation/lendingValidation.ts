
import { Asset } from "@/types/wallet";
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

// Validation utilities for lending operations
export const validateLendingOperation = (
  asset: string,
  amount: number,
  userAssets: Asset[]
): { valid: boolean; message?: string } => {
  console.log("🔍 [VALIDATION] Validating lending operation:", { asset, amount });
  
  if (amount <= 0) {
    return { valid: false, message: "Valor deve ser maior que zero" };
  }
  
  const userAsset = userAssets.find(a => a.symbol === asset);
  if (!userAsset || !hasEnoughBalanceForLending(userAsset.amount, amount)) {
    return { 
      valid: false, 
      message: `Saldo insuficiente. Você tem ${formatDecimal(userAsset?.amount || 0)} ${asset}, mas precisa de ${formatDecimal(amount)}` 
    };
  }
  
  console.log("✅ [VALIDATION] Lending operation valid");
  return { valid: true };
};

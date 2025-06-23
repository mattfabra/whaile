
import { Asset } from "@/types/wallet";
import { FIXED_LTV_RATIO } from "@/services/crypto/ltvService";
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

export const validateBorrowingOperation = (
  asset: string,
  amount: number,
  collateralAsset: string,
  collateralAmount: number,
  userAssets: Asset[],
  prices: { symbol: string; price: number }[]
): { valid: boolean; message?: string; requiredCollateral?: number } => {
  console.log("🔍 [VALIDATION] Validating borrowing operation:", {
    asset,
    amount,
    collateralAsset,
    collateralAmount
  });
  
  if (amount <= 0) {
    return { valid: false, message: "Valor do empréstimo deve ser maior que zero" };
  }
  
  if (collateralAmount <= 0) {
    return { valid: false, message: "Valor do colateral deve ser maior que zero" };
  }
  
  // Check if user has enough collateral using enhanced tolerance for lending
  const userCollateralAsset = userAssets.find(a => a.symbol === collateralAsset);
  if (!userCollateralAsset || !hasEnoughBalanceForLending(userCollateralAsset.amount, collateralAmount)) {
    return {
      valid: false,
      message: `Colateral insuficiente. Você tem ${formatDecimal(userCollateralAsset?.amount || 0)} ${collateralAsset}, mas precisa de ${formatDecimal(collateralAmount)}`
    };
  }
  
  // Calculate required collateral based on LTV
  const borrowPrice = prices.find(p => p.symbol === asset)?.price || 0;
  const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
  
  if (borrowPrice === 0 || collateralPrice === 0) {
    return { valid: false, message: "Não foi possível obter preços dos ativos" };
  }
  
  const borrowValueUsd = amount * borrowPrice;
  const requiredCollateralValue = borrowValueUsd / FIXED_LTV_RATIO;
  const requiredCollateralAmount = requiredCollateralValue / collateralPrice;
  
  if (!hasEnoughBalanceForLending(collateralAmount, requiredCollateralAmount)) {
    return {
      valid: false,
      message: `Colateral insuficiente. Necessário: ${formatDecimal(requiredCollateralAmount)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%)`,
      requiredCollateral: requiredCollateralAmount
    };
  }
  
  console.log("✅ [VALIDATION] Borrowing operation valid");
  return { valid: true };
};

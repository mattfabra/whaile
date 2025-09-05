import { Asset } from "@/types/wallet";
import { calculateRequiredCollateral } from "@/services/crypto/ltvService";
import { priceStore } from "@/services/crypto/price/priceStore";

interface EarlyValidationResult {
  canProceed: boolean;
  message?: string;
  requiredCollateral?: number;
  userCollateralBalance?: number;
}

/**
 * Early validation for borrowing operations before opening dialog
 * Checks if user has sufficient collateral to proceed with the borrowing
 */
export const validateEarlyBorrowingOperation = (
  borrowAsset: string,
  borrowAmount: number,
  collateralAsset: string,
  userAssets: Asset[]
): EarlyValidationResult => {
  
  // Get user's collateral balance
  const userCollateralAsset = userAssets.find(a => a.symbol === collateralAsset);
  const userCollateralBalance = userCollateralAsset?.amount || 0;
  
  // Get prices with fallback for stablecoins
  const prices = [...priceStore.prices];
  const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
  stablecoins.forEach(coin => {
    if (!prices.find(p => p.symbol === coin)) {
      prices.push({ 
        symbol: coin, 
        price: 1.0, 
        name: coin, 
        change24h: 0, 
        volume24h: 0,
        marketCap: 0,
        lastUpdated: new Date().toISOString()
      });
    }
  });
  
  // Calculate required collateral
  let requiredCollateral: number;
  try {
    requiredCollateral = calculateRequiredCollateral(borrowAsset, borrowAmount, collateralAsset, prices);
  } catch (error) {
    return {
      canProceed: false,
      message: "Não foi possível calcular o colateral necessário. Verifique se os tokens são válidos."
    };
  }
  
  // Check if user has any of the collateral asset
  if (userCollateralBalance === 0) {
    return {
      canProceed: false,
      message: `Você não possui ${collateralAsset} para usar como colateral.`,
      requiredCollateral,
      userCollateralBalance
    };
  }
  
  // Check if user has enough collateral
  if (userCollateralBalance < requiredCollateral) {
    const shortfall = requiredCollateral - userCollateralBalance;
    return {
      canProceed: false,
      message: `Colateral insuficiente. Você tem ${userCollateralBalance.toFixed(6)} ${collateralAsset}, mas precisa de ${requiredCollateral.toFixed(6)} ${collateralAsset}. Faltam ${shortfall.toFixed(6)} ${collateralAsset}.`,
      requiredCollateral,
      userCollateralBalance
    };
  }
  
  // All checks passed
  return {
    canProceed: true,
    requiredCollateral,
    userCollateralBalance
  };
};
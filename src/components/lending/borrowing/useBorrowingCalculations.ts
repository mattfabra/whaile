
import { useMemo } from "react";
import { FIXED_LTV_RATIO } from "@/services/crypto/ltvService";

export const useBorrowingCalculations = (
  amount: string,
  collateralAmount: string,
  token: string,
  collateralAsset: string,
  prices: Array<{ symbol: string; price: number }>
) => {
  const collateralRatio = useMemo(() => {
    const numAmount = parseFloat(amount) || 0;
    const numCollateral = parseFloat(collateralAmount) || 0;
    
    if (numAmount <= 0 || numCollateral <= 0) return 0;
    
    // Find prices
    const borrowPrice = prices.find(p => p.symbol === token)?.price || 0;
    const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
    
    if (borrowPrice === 0 || collateralPrice === 0) return 0;
    
    const borrowValueUsd = numAmount * borrowPrice;
    const collateralValueUsd = numCollateral * collateralPrice;
    
    return (collateralValueUsd / borrowValueUsd) * 100;
  }, [amount, collateralAmount, token, collateralAsset, prices]);

  const fixedLtvPercentage = FIXED_LTV_RATIO * 100;
  const minCollateralRatio = (1 / FIXED_LTV_RATIO) * 100;

  return {
    collateralRatio,
    fixedLtvPercentage,
    minCollateralRatio
  };
};

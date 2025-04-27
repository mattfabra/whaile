
import { Asset } from "@/types/wallet";
import { DUST_THRESHOLD } from "@/constants/wallet";

export const useSwapValidation = () => {
  const validateSwapOperation = (
    assets: Asset[],
    fromCrypto: string,
    fromAmount: number
  ) => {
    const sourceAssetIndex = assets.findIndex(
      a => a.symbol.toUpperCase() === fromCrypto.toUpperCase()
    );
    
    if (sourceAssetIndex === -1) {
      console.error(`Source asset ${fromCrypto} not found`);
      return false;
    }
    
    const currentAmount = assets[sourceAssetIndex].amount;
    const isSellingAll = Math.abs(currentAmount - fromAmount) < DUST_THRESHOLD;
    
    return {
      isValid: true,
      sourceAssetIndex,
      currentAmount,
      isSellingAll
    };
  };

  return { validateSwapOperation };
};

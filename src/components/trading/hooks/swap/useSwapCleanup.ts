
import { Asset } from "@/types/wallet";
import { DUST_THRESHOLD } from "@/constants/wallet";

export const useSwapCleanup = () => {
  const cleanupSourceAsset = (
    assets: Asset[],
    fromCrypto: string,
    isSellingAll: boolean,
    currentAmount: number,
    fromAmount: number
  ) => {
    if (isSellingAll || (currentAmount - fromAmount) <= DUST_THRESHOLD) {
      console.log(`CRITICAL FIX: Removing ${fromCrypto} completely from portfolio`);
      const updatedAssets = assets.filter(asset => 
        asset.symbol.toUpperCase() !== fromCrypto.toUpperCase()
      );
      
      // Verify removal was successful
      const stillExists = updatedAssets.some(a => 
        a.symbol.toUpperCase() === fromCrypto.toUpperCase()
      );
      
      if (stillExists) {
        console.error(`CRITICAL ERROR: Failed to remove ${fromCrypto} despite attempt`);
        return updatedAssets.filter(asset => 
          asset.symbol.toUpperCase() !== fromCrypto.toUpperCase()
        );
      }
      
      return updatedAssets;
    }
    
    return assets.map(asset => {
      if (asset.symbol.toUpperCase() === fromCrypto.toUpperCase()) {
        return {
          ...asset,
          amount: asset.amount - fromAmount
        };
      }
      return asset;
    });
  };

  const verifyAndUpdateTargetAsset = (
    assets: Asset[],
    toCrypto: string,
    toAmount: number,
    toCryptoName: string | undefined,
    toCryptoPrice: number,
    addAssetDirectly: (symbol: string, name: string, amount: number) => void
  ) => {
    const targetAssetIndex = assets.findIndex(
      a => a.symbol.toUpperCase() === toCrypto.toUpperCase()
    );
    
    const usdValue = toAmount * toCryptoPrice;
    
    if (targetAssetIndex >= 0) {
      assets[targetAssetIndex] = {
        ...assets[targetAssetIndex],
        amount: assets[targetAssetIndex].amount + toAmount,
        value: assets[targetAssetIndex].value + usdValue
      };
      return assets;
    }
    
    assets.push({
      symbol: toCrypto,
      name: toCryptoName || toCrypto,
      amount: toAmount,
      value: usdValue
    });
    
    // Verify target asset was added
    const verifyTargetExists = assets.some(a => 
      a.symbol.toUpperCase() === toCrypto.toUpperCase()
    );
    
    if (!verifyTargetExists) {
      console.error(`CRITICAL ERROR: Target asset ${toCrypto} not found after swap operation`);
      addAssetDirectly(toCrypto, toCryptoName || toCrypto, toAmount);
    }
    
    return assets;
  };

  return { cleanupSourceAsset, verifyAndUpdateTargetAsset };
};

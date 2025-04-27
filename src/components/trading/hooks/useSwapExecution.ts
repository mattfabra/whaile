
import { useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeExecutionProps } from "./types/tradeTypes";
import { useSwapValidation } from "./swap/useSwapValidation";
import { useSwapCleanup } from "./swap/useSwapCleanup";
import { useSwapEvents } from "./swap/useSwapEvents";
import { toast } from "sonner";

export const useSwapExecution = () => {
  const { assets, setAssets, addAssetDirectly } = useWallet();
  const { prices } = useCryptoPrices();
  const { validateSwapOperation } = useSwapValidation();
  const { cleanupSourceAsset, verifyAndUpdateTargetAsset } = useSwapCleanup();
  const { dispatchSwapEvents } = useSwapEvents();
  
  const executeSwap = useCallback(async ({
    fromCrypto,
    toCrypto,
    fromAmount,
    toAmount,
    price,
    fromCryptoName,
    toCryptoName
  }: TradeExecutionProps) => {
    console.log(`SWAP operation: ${fromAmount} ${fromCrypto} → ${toAmount} ${toCrypto}`);
    
    // Initial validation
    const validation = validateSwapOperation(assets, fromCrypto, fromAmount);
    if (!validation.isValid) {
      toast.error("Invalid swap operation");
      return false;
    }
    
    const { sourceAssetIndex, currentAmount, isSellingAll } = validation;
    
    try {
      // Record initial state for debugging
      console.log("SWAP CRITICAL: Assets before swap:", 
        assets.map(a => `${a.symbol}: ${a.amount}`));
      
      // Get accurate pricing information
      const toCryptoInfo = prices.find(p => 
        p.symbol.toUpperCase() === toCrypto.toUpperCase()
      );
      const toCryptoPrice = toCryptoInfo?.price || 0;
      
      // Step 1: Remove or update source asset
      let updatedAssets = cleanupSourceAsset(
        assets,
        fromCrypto,
        isSellingAll!,
        currentAmount!,
        fromAmount
      );
      
      // Step 2: Add or update target asset
      updatedAssets = verifyAndUpdateTargetAsset(
        updatedAssets,
        toCrypto,
        toAmount,
        toCryptoName,
        toCryptoPrice,
        addAssetDirectly
      );
      
      // Update wallet state
      setAssets(updatedAssets);
      
      // Dispatch events
      dispatchSwapEvents('swap-operation-complete', {
        fromCrypto,
        toCrypto,
        fromAmount,
        toAmount,
        usdValue: toAmount * toCryptoPrice,
        fullSwap: isSellingAll!
      });
      
      return true;
    } catch (error) {
      console.error("Swap execution error:", error);
      return false;
    }
  }, [assets, setAssets, prices, addAssetDirectly]);
  
  return { executeSwap };
};

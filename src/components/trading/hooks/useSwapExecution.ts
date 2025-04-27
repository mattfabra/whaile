
import { useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeExecutionProps } from "./types/tradeTypes";
import { validateTradeBalance } from "./utils/tradeValidation";
import { toast } from "sonner";

export const useSwapExecution = () => {
  const { assets, setAssets } = useWallet();
  const { prices } = useCryptoPrices();
  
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
    
    // Validate balances
    const validation = validateTradeBalance(assets, fromCrypto, fromAmount);
    if (!validation.isValid) {
      toast.error(validation.message);
      return false;
    }
    
    // Record initial state for debugging
    const initialAssets = [...assets];
    console.log("SWAP CRITICAL: Assets before swap:", initialAssets.map(a => `${a.symbol}: ${a.amount}`));
    
    try {
      const DUST_THRESHOLD = 0.00001;
      
      // Find source asset
      const sourceAssetIndex = assets.findIndex(
        a => a.symbol.toUpperCase() === fromCrypto.toUpperCase()
      );
      
      if (sourceAssetIndex === -1) {
        console.error(`Source asset ${fromCrypto} not found`);
        return false;
      }
      
      // Check if selling entire balance
      const currentAmount = assets[sourceAssetIndex].amount;
      const isSellingAll = Math.abs(currentAmount - fromAmount) < DUST_THRESHOLD;
      
      console.log(`SWAP SOURCE: ${fromCrypto}, Amount: ${fromAmount}, Current: ${currentAmount}, Selling All: ${isSellingAll}`);
      
      // Create new assets array
      let updatedAssets = [...assets];
      
      // Remove source asset if selling all
      if (isSellingAll) {
        console.log(`CRITICAL FIX: Removing ${fromCrypto} completely from portfolio`);
        updatedAssets = updatedAssets.filter((_, index) => index !== sourceAssetIndex);
      } else {
        updatedAssets[sourceAssetIndex] = {
          ...updatedAssets[sourceAssetIndex],
          amount: currentAmount - fromAmount
        };
      }
      
      // Add or update target asset
      const targetAssetIndex = updatedAssets.findIndex(
        a => a.symbol.toUpperCase() === toCrypto.toUpperCase()
      );
      
      const fromCryptoPrice = prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase())?.price || 0;
      const usdValue = fromAmount * fromCryptoPrice;
      
      if (targetAssetIndex >= 0) {
        updatedAssets[targetAssetIndex] = {
          ...updatedAssets[targetAssetIndex],
          amount: updatedAssets[targetAssetIndex].amount + toAmount
        };
      } else {
        updatedAssets.push({
          symbol: toCrypto,
          name: toCryptoName || toCrypto,
          amount: toAmount,
          value: usdValue
        });
      }
      
      // Update wallet state
      console.log("Updated assets:", updatedAssets.map(a => `${a.symbol}: ${a.amount}`));
      setAssets(updatedAssets);
      
      // Dispatch events
      const portfolioUpdateEvent = new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'swap-operation-complete',
          fromCrypto,
          toCrypto,
          fromAmount,
          toAmount,
          usdValue,
          fullSwap: isSellingAll
        }
      });
      window.dispatchEvent(portfolioUpdateEvent);
      
      return true;
    } catch (error) {
      console.error("Swap execution error:", error);
      return false;
    }
  }, [assets, setAssets, prices]);
  
  return { executeSwap };
};

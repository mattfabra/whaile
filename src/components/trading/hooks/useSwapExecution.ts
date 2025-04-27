
import { useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeExecutionProps } from "./types/tradeTypes";
import { validateTradeBalance } from "./utils/tradeValidation";
import { toast } from "sonner";

export const useSwapExecution = () => {
  const { assets, setAssets, addAssetDirectly } = useWallet();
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
      
      // CRITICAL FIX: Properly add or update target asset
      const targetAssetIndex = updatedAssets.findIndex(
        a => a.symbol.toUpperCase() === toCrypto.toUpperCase()
      );
      
      // Get accurate pricing information for proper valuation
      const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
      const toCryptoPrice = toCryptoInfo?.price || 0;
      const usdValue = toAmount * toCryptoPrice;
      
      console.log(`SWAP TARGET: ${toCrypto}, Amount: ${toAmount}, USD Value: ${usdValue}`);
      
      if (targetAssetIndex >= 0) {
        // Update existing asset
        updatedAssets[targetAssetIndex] = {
          ...updatedAssets[targetAssetIndex],
          amount: updatedAssets[targetAssetIndex].amount + toAmount,
          // Update value based on current price for accurate portfolio valuation
          value: updatedAssets[targetAssetIndex].value + usdValue
        };
        console.log(`Updated existing ${toCrypto}: new amount=${updatedAssets[targetAssetIndex].amount}`);
      } else {
        // Add new asset with proper name and value
        updatedAssets.push({
          symbol: toCrypto,
          name: toCryptoName || toCrypto,
          amount: toAmount,
          value: usdValue
        });
        console.log(`Added new asset ${toCrypto}: amount=${toAmount}, value=${usdValue}`);
      }
      
      // Verify target asset was added
      const verifyTargetExists = updatedAssets.some(a => a.symbol.toUpperCase() === toCrypto.toUpperCase());
      if (!verifyTargetExists) {
        console.error(`CRITICAL ERROR: Target asset ${toCrypto} not found after swap operation`);
        // Fixed: Changed conditional check from void to boolean
        const directAddSuccess = addAssetDirectly(toCrypto, toCryptoName || toCrypto, toAmount);
        console.log("Direct add result:", directAddSuccess);
        if (directAddSuccess === false) {
          console.error(`Failed to add ${toCrypto} using direct method`);
          return false;
        }
        console.log(`Used fallback method to add ${toCrypto}`);
        return true;
      }
      
      // Update wallet state with the updated assets array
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
          fullSwap: isSellingAll,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(portfolioUpdateEvent);
      
      // Double-check the portfolio after a short delay to ensure the update was applied
      setTimeout(() => {
        const currentPortfolio = assets;
        const targetNowExists = currentPortfolio.some(a => a.symbol.toUpperCase() === toCrypto.toUpperCase());
        
        if (!targetNowExists) {
          console.warn(`Target asset ${toCrypto} still not found after swap. Attempting additional refresh.`);
          // Dispatch another event to force refresh
          const forcedUpdateEvent = new CustomEvent('portfolio-updated', {
            detail: { source: 'swap-recovery-attempt', timestamp: Date.now() }
          });
          window.dispatchEvent(forcedUpdateEvent);
        }
      }, 100);
      
      return true;
    } catch (error) {
      console.error("Swap execution error:", error);
      return false;
    }
  }, [assets, setAssets, prices, addAssetDirectly]);
  
  return { executeSwap };
};

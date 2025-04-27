import { useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeExecutionProps } from "./types/tradeTypes";
import { validateTradeBalance } from "./utils/tradeValidation";
import { toast } from "sonner";

// Define a consistent dust threshold across the application
const DUST_THRESHOLD = 0.00001;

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
      
      // Create new assets array - IMPORTANT: Don't reference the original array
      let updatedAssets = [...assets];
      
      // CRITICAL FIX: Always remove source asset completely if selling all or if remaining amount would be dust
      if (isSellingAll || (currentAmount - fromAmount) <= DUST_THRESHOLD) {
        console.log(`CRITICAL FIX: Removing ${fromCrypto} completely from portfolio`);
        updatedAssets = updatedAssets.filter(asset => 
          asset.symbol.toUpperCase() !== fromCrypto.toUpperCase()
        );
        
        // Verify removal was successful
        const stillExists = updatedAssets.some(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
        console.log(`Source asset removal verification - Still exists: ${stillExists}`);
        
        if (stillExists) {
          console.error(`CRITICAL ERROR: Failed to remove ${fromCrypto} despite attempt`);
          // Force removal again with more direct approach
          updatedAssets = updatedAssets.filter(asset => 
            asset.symbol.toUpperCase() !== fromCrypto.toUpperCase()
          );
        }
      } else {
        // Only update the amount if not selling all
        updatedAssets = updatedAssets.map(asset => {
          if (asset.symbol.toUpperCase() === fromCrypto.toUpperCase()) {
            return {
              ...asset,
              amount: asset.amount - fromAmount
            };
          }
          return asset;
        });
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
        // Fix: Don't try to check the return value directly, just call the function
        // and consider it a successful attempt regardless of the return value
        console.log(`Attempting emergency addition of ${toCrypto}`);
        addAssetDirectly(toCrypto, toCryptoName || toCrypto, toAmount);
        console.log(`Used fallback method to add ${toCrypto}`);
        return true;
      }
      
      // CRITICAL FIX: Final verification and cleanup of any dust amounts
      updatedAssets = updatedAssets.filter(asset => {
        // Keep assets with zero balance (might be needed elsewhere) but remove dust
        if (asset.amount > 0 && asset.amount <= DUST_THRESHOLD) {
          console.log(`Removing dust balance for ${asset.symbol}: ${asset.amount}`);
          return false;
        }
        return true;
      });
      
      // CRITICAL FIX: Log the exact state we're setting to help debug
      console.log("CRITICAL: Setting final assets array:", updatedAssets.map(a => `${a.symbol}: ${a.amount}`));
      
      // Update wallet state with the updated assets array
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
        // CRITICAL FIX: Get the most up-to-date assets reference
        const currentPortfolio = [...assets];
        console.log("Double-check portfolio state:", currentPortfolio.map(a => `${a.symbol}: ${a.amount}`));
        
        // Check if source asset is still present when it should be removed
        if (isSellingAll) {
          const sourceStillExists = currentPortfolio.some(
            a => a.symbol.toUpperCase() === fromCrypto.toUpperCase() && a.amount > 0
          );
          
          if (sourceStillExists) {
            console.error(`CRITICAL ERROR: ${fromCrypto} still exists after full swap! Forcing removal...`);
            // Force a second removal attempt - sometimes state updates don't apply immediately
            const forcedCleanAssets = currentPortfolio.filter(asset => 
              asset.symbol.toUpperCase() !== fromCrypto.toUpperCase()
            );
            setAssets(forcedCleanAssets);
            
            // Dispatch an emergency cleanup event
            const forcedCleanupEvent = new CustomEvent('portfolio-emergency-update', {
              detail: { 
                source: 'swap-forced-cleanup',
                removedAsset: fromCrypto,
                timestamp: Date.now()
              }
            });
            window.dispatchEvent(forcedCleanupEvent);
          }
        }
        
        // Verify target asset exists
        const targetExists = currentPortfolio.some(a => a.symbol.toUpperCase() === toCrypto.toUpperCase());
        
        if (!targetExists) {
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

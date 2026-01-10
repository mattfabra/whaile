
import { useEffect, useRef } from 'react';
import { Asset } from "@/types/wallet";
import { useAssetOperations } from "../operations";
import { loadAssets, loadStakingPositions } from "@/services/crypto/portfolioService";

export const useWalletInitialization = (
  assetOps: ReturnType<typeof useAssetOperations>
) => {
  // Add ref to track if initialization has been done
  const hasInitialized = useRef(false);

  useEffect(() => {
    // CRITICAL FIX: Only initialize once
    if (hasInitialized.current) {
      console.log("Wallet already initialized, skipping initialization");
      return;
    }

    // Define a function to initialize wallet
    const initializeWallet = () => {
      console.log("=== INITIALIZING WALLET STATE ===");
      
      // Load assets from localStorage or use empty defaults (real balances come from blockchain)
      const storedAssets = loadAssets();
      
      if (storedAssets && storedAssets.length > 0) {
        console.log("Loaded stored assets:", storedAssets);
        
        // CRITICAL FIX: Filter out any potential dust assets during initialization
        // Also filter out the fake USDT that was previously used for testing
        const DUST_THRESHOLD = 0.00001;
        const validAssets = storedAssets.filter(asset => {
          // Remove dust
          if (asset.amount <= DUST_THRESHOLD) return false;
          // Remove the old fake 10000 USDT test balance
          if (asset.symbol === 'USDT' && asset.amount === 10000) {
            console.log("Removing old fake USDT test balance");
            return false;
          }
          return true;
        });
        
        if (validAssets.length !== storedAssets.length) {
          console.log("Filtered out assets during initialization:", 
            storedAssets.filter(a => a.amount <= DUST_THRESHOLD || (a.symbol === 'USDT' && a.amount === 10000)).map(a => a.symbol));
        }
        
        assetOps.setAssets(validAssets);
      } else {
        // Initialize with empty assets - real balances come from on-chain
        console.log("No stored assets found, initializing with empty wallet");
        assetOps.setAssets([]);
      }
      
      // Set balance to 0 (we'll use blockchain balance instead)
      assetOps.setBalance(0);
      
      console.log("Wallet initialization complete");
    };

    // Execute initialization once
    initializeWallet();
    hasInitialized.current = true;
    
    // CRITICAL FIX: Broadcast an event that initialization is complete
    const initEvent = new CustomEvent('wallet-initialized', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(initEvent);
  }, [assetOps]);
};

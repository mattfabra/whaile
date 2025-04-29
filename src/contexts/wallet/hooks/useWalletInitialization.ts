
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
      
      // Load assets from localStorage or use defaults
      const storedAssets = loadAssets();
      
      if (storedAssets && storedAssets.length > 0) {
        console.log("Loaded stored assets:", storedAssets);
        
        // CRITICAL FIX: Filter out any potential dust assets during initialization
        const DUST_THRESHOLD = 0.00001;
        const validAssets = storedAssets.filter(asset => asset.amount > DUST_THRESHOLD);
        
        if (validAssets.length !== storedAssets.length) {
          console.log("Filtered out dust assets during initialization:", 
            storedAssets.filter(a => a.amount <= DUST_THRESHOLD).map(a => a.symbol));
        }
        
        assetOps.setAssets(validAssets);
      } else {
        // Initialize with 10,000 USDT only if no assets are found
        console.log("No stored assets found, initializing with 10,000 USDT");
        assetOps.setAssets([]);  // Clear first to avoid duplicates
        assetOps.addAssetDirectly("USDT", "Tether", 10000);
      }
      
      // Set balance to 0 (we'll use USDT asset instead)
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

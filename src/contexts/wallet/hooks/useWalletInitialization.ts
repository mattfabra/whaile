
import { useEffect } from 'react';
import { Asset } from "@/types/wallet";
import { useAssetOperations } from "../operations";

export const useWalletInitialization = (
  assetOps: ReturnType<typeof useAssetOperations>
) => {
  useEffect(() => {
    // Define a function to reset wallet to initial state
    const resetWalletToInitialState = () => {
      console.log("=== PERFORMING FULL WALLET RESET ===");
      
      // Clear localStorage of all portfolio-related data
      localStorage.removeItem('whale_assets');
      localStorage.removeItem('whale_transactions');
      localStorage.removeItem('whale_balance');
      localStorage.removeItem('portfolio_chart_data');
      localStorage.removeItem('portfolio_chart_timestamp');
      localStorage.removeItem('portfolio_transaction_digest');
      
      // Clear assets first (removes all existing assets)
      assetOps.setAssets([]);
      
      // Set balance to 0 (we'll use USDT instead)
      assetOps.setBalance(0);
      
      // Add exactly 10,000 USDT using the direct method
      assetOps.addAssetDirectly("USDT", "Tether", 10000);
      
      console.log("Wallet reset complete - only 10,000 USDT remaining");
    };

    // Execute reset once on component mount
    resetWalletToInitialState();
  }, [assetOps]);
};

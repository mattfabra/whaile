
import { useEffect } from 'react';
import { Asset } from "@/types/wallet";

const DUST_THRESHOLD = 0.00001;

export const usePortfolioUpdates = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  // Register a listener to handle portfolio-updated events
  useEffect(() => {
    const handleExternalPortfolioUpdate = (event: Event) => {
      if (event instanceof CustomEvent && event.type === 'portfolio-updated') {
        // Force update of portfolio with dust asset cleanup
        const filteredAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
        
        // Only update if there's a difference
        if (JSON.stringify(filteredAssets) !== JSON.stringify(assets)) {
          console.log("WalletContext: Updating assets after portfolio update event");
          setAssets([...filteredAssets]);
        }
        
        // If this was a swap operation, log detailed info
        if (event instanceof CustomEvent && event.detail?.source === 'swap-operation') {
          console.log("WalletContext: Processing swap operation:", event.detail);
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    };
  }, [assets, setAssets]);
};

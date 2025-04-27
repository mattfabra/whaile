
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
        console.log("Portfolio updated event received:", event.detail?.source || "unknown source");
        
        // Force update of portfolio with dust asset cleanup
        const filteredAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
        
        // Log any assets that will be removed
        const removedAssets = assets.filter(asset => asset.amount <= DUST_THRESHOLD && asset.amount > 0);
        if (removedAssets.length > 0) {
          console.log("Removing dust assets during portfolio update:", 
            removedAssets.map(a => `${a.symbol}: ${a.amount}`));
        }
        
        // Only update if there's a difference
        if (JSON.stringify(filteredAssets) !== JSON.stringify(assets)) {
          console.log("WalletContext: Updating assets after portfolio update event");
          console.log("Before update:", assets.map(a => `${a.symbol}: ${a.amount}`));
          console.log("After update:", filteredAssets.map(a => `${a.symbol}: ${a.amount}`));
          setAssets([...filteredAssets]);
        }
        
        // If this was a swap operation, perform additional cleanup
        if (event.detail?.source === 'swap-operation-complete' || 
            event.detail?.source === 'swap-final-refresh') {
          console.log("WalletContext: Special cleanup for swap operation");
          
          // Additional verification to ensure swapped asset is removed if needed
          if (event.detail?.fromCrypto && event.detail?.fullSwap === true) {
            const fromCrypto = event.detail.fromCrypto;
            const assetStillExists = assets.some(a => 
              a.symbol.toUpperCase() === fromCrypto.toUpperCase() && a.amount > 0
            );
            
            if (assetStillExists) {
              console.log(`CRITICAL FIX: Force removing ${fromCrypto} that should have been removed`);
              const cleanedAssets = assets.filter(a => 
                a.symbol.toUpperCase() !== fromCrypto.toUpperCase() || a.amount <= 0
              );
              setAssets([...cleanedAssets]);
            }
          }
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    };
  }, [assets, setAssets]);
};

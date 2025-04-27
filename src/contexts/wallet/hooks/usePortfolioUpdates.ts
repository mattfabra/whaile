
import { useEffect } from 'react';
import { Asset } from "@/types/wallet";
import { DUST_THRESHOLD } from "@/constants/wallet";

export const usePortfolioUpdates = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  useEffect(() => {
    const handleExternalPortfolioUpdate = (event: Event) => {
      if (event instanceof CustomEvent && event.type === 'portfolio-updated') {
        console.log("Portfolio updated event received:", event.detail?.source || "unknown source");
        
        const filteredAssets = assets.filter(asset => {
          if (asset.amount <= DUST_THRESHOLD) {
            console.log(`Filtering out ${asset.symbol} with ${asset.amount} amount (≤ dust threshold)`);
            return false;
          }
          return true;
        });
        
        const removedAssets = assets.filter(asset => asset.amount <= DUST_THRESHOLD && asset.amount > 0);
        if (removedAssets.length > 0) {
          console.log("Removing dust/zero assets during portfolio update:", 
            removedAssets.map(a => `${a.symbol}: ${a.amount}`));
        }
        
        if (JSON.stringify(filteredAssets) !== JSON.stringify(assets)) {
          console.log("WalletContext: Updating assets after portfolio update event");
          console.log("Before update:", assets.map(a => `${a.symbol}: ${a.amount}`));
          console.log("After update:", filteredAssets.map(a => `${a.symbol}: ${a.amount}`));
          setAssets([...filteredAssets]);
        }
        
        if (event.detail?.source === 'swap-operation-complete' || 
            event.detail?.source === 'swap-final-refresh') {
          console.log("WalletContext: Special cleanup for swap operation");
          
          if (event.detail?.fromCrypto && event.detail?.fullSwap === true) {
            const fromCrypto = event.detail.fromCrypto;
            const assetStillExists = assets.some(a => 
              a.symbol.toUpperCase() === fromCrypto.toUpperCase() && a.amount > 0
            );
            
            if (assetStillExists) {
              console.log(`CRITICAL FIX: Force removing ${fromCrypto} that should have been removed`);
              const cleanedAssets = assets.filter(a => 
                a.symbol.toUpperCase() !== fromCrypto.toUpperCase()
              );
              setAssets([...cleanedAssets]);
              
              console.log("Portfolio after forced cleanup:", 
                cleanedAssets.map(a => `${a.symbol}: ${a.amount}`));
            }
          }
        }
      }
    };
    
    const handleEmergencyUpdate = (event: Event) => {
      if (event instanceof CustomEvent && event.type === 'portfolio-emergency-update') {
        console.log("Emergency portfolio update received:", event.detail?.source || "unknown");
        
        if (event.detail?.source === 'swap-forced-cleanup' && event.detail?.removedAsset) {
          const assetToRemove = event.detail.removedAsset;
          console.log(`Emergency removal of ${assetToRemove} requested`);
          
          const forcedCleanAssets = assets.filter(a => 
            a.symbol.toUpperCase() !== assetToRemove.toUpperCase()
          );
          
          if (forcedCleanAssets.length !== assets.length) {
            console.log(`Emergency cleanup removed ${assets.length - forcedCleanAssets.length} assets`);
            setAssets([...forcedCleanAssets]);
          }
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    window.addEventListener('portfolio-emergency-update', handleEmergencyUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handleExternalPortfolioUpdate);
      window.removeEventListener('portfolio-emergency-update', handleEmergencyUpdate);
    };
  }, [assets, setAssets]);
};

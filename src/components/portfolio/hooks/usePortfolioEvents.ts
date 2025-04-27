
import { useEffect, useCallback } from 'react';
import { Asset } from '@/types/wallet';
import { toast } from 'sonner';
import { DUST_THRESHOLD } from '@/constants/wallet';

export const usePortfolioEvents = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  refreshPrices: () => void,
  forceRender: number,
  setForceRender: React.Dispatch<React.SetStateAction<number>>,
  setRefreshTrigger: React.Dispatch<React.SetStateAction<number>>
) => {
  // Enhanced portfolio update listener with a more aggressive refresh strategy
  useEffect(() => {
    const handlePortfolioUpdated = (event: Event) => {
      console.log("Portfolio update received in PersonalPortfolio");
      
      if (event instanceof CustomEvent) {
        console.log("Event details:", event.detail);
        
        if (event.detail?.source === 'swap-operation-complete' || 
            event.detail?.source === 'swap-operation' ||
            event.detail?.fullSwap === true) {
          
          console.log("⚠️ Swap operation detected, performing full refresh sequence");
          
          // Custom swap completion toast with more details
          if (event.detail?.fromCrypto && event.detail?.toCrypto && event.detail?.toAmount) {
            toast.success(
              `Swap concluído: ${event.detail.fromAmount} ${event.detail.fromCrypto} → ${Number(event.detail.toAmount).toFixed(6)} ${event.detail.toCrypto}`, 
              { duration: 3000 }
            );
          }
          
          // Verify the destination asset was created
          if (event.detail?.toCrypto) {
            const targetAsset = assets.find(
              a => a.symbol.toUpperCase() === event.detail.toCrypto.toUpperCase()
            );
            
            if (!targetAsset && event.detail?.toAmount > 0) {
              console.warn(`Target asset ${event.detail.toCrypto} missing after swap operation`);
            }
          }
          
          // CRITICAL ENHANCEMENT: Explicitly remove the source asset if this was a full swap
          if (event.detail?.fullSwap === true && event.detail?.fromCrypto) {
            const sourceAssetExists = assets.some(asset => 
              asset.symbol.toUpperCase() === event.detail.fromCrypto.toUpperCase()
            );
            
            if (sourceAssetExists) {
              console.log(`CRITICAL: Force removing source asset ${event.detail.fromCrypto} after full swap`);
              
              // Get fresh assets array copy
              const updatedAssets = assets.filter(asset => 
                asset.symbol.toUpperCase() !== event.detail.fromCrypto.toUpperCase()
              );
              
              // Update the assets state
              setAssets(updatedAssets);
            }
          }
          
          // Multi-stage refresh sequence for swap operations
          refreshPrices();
          setForceRender(prev => prev + 1);
          
          setTimeout(() => {
            if (assets.some(a => a.amount <= DUST_THRESHOLD)) {
              const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
              setAssets(cleanedAssets);
            }
            
            setRefreshTrigger(prev => prev + 1);
            
            setTimeout(() => {
              setRefreshTrigger(prev => prev + 1);
              setForceRender(prev => prev + 1);
              refreshPrices();
              
              setTimeout(() => {
                const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
                if (cleanedAssets.length !== assets.length) {
                  setAssets(cleanedAssets);
                }
                
                setRefreshTrigger(prev => prev + 1);
                refreshPrices();
              }, 300);
            }, 150);
          }, 50);
        }
        
        // Handle emergency recovery events
        else if (event.detail?.source === 'swap-recovery' || 
                 event.detail?.source === 'asset-direct-add' ||
                 event.detail?.source === 'swap-forced-removal') {
          console.log("⚠️ Recovery operation detected, performing extra refresh");
          
          // For forced removals, ensure the asset is gone
          if (event.detail?.source === 'swap-forced-removal' && event.detail?.removedAsset) {
            const assetToRemove = event.detail.removedAsset;
            console.log(`Emergency removal of ${assetToRemove} requested`);
            
            // Check if the asset still exists in the portfolio
            const assetStillExists = assets.some(a => 
              a.symbol.toUpperCase() === assetToRemove.toUpperCase()
            );
            
            if (assetStillExists) {
              // Force remove the asset
              const cleanedAssets = assets.filter(a => 
                a.symbol.toUpperCase() !== assetToRemove.toUpperCase()
              );
              setAssets(cleanedAssets);
              console.log(`Emergency cleanup completed: Removed ${assetToRemove}`);
            }
          }
          
          // Immediately refresh everything
          refreshPrices();
          setForceRender(prev => prev + 1);
          setRefreshTrigger(prev => prev + 1);
          
          // Then do additional refreshes after a delay
          setTimeout(() => {
            refreshPrices();
            setForceRender(prev => prev + 1);
            setRefreshTrigger(prev => prev + 1);
          }, 200);
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    
    // Also handle emergency update events
    window.addEventListener('portfolio-emergency-update', handlePortfolioUpdated);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
      window.removeEventListener('portfolio-emergency-update', handlePortfolioUpdated);
    };
  }, [assets, refreshPrices, setAssets, setForceRender, setRefreshTrigger]);
};

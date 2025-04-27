
import { useEffect, useCallback } from 'react';
import { Asset } from '@/types/wallet';
import { toast } from 'sonner';
import { refreshPrices } from '@/services/crypto';

const DUST_THRESHOLD = 0.00001;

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
          
          if (event.detail?.fromCrypto && event.detail?.toCrypto) {
            toast.success(`Swap concluído: ${event.detail?.fromAmount} ${event.detail?.fromCrypto} → ${event.detail?.toCrypto}`, {
              duration: 3000,
            });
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
      }
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    return () => window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
  }, [assets, refreshPrices, setAssets, setForceRender, setRefreshTrigger]);
};

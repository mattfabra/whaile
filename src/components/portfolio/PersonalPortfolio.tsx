
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Leaf, RefreshCw } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Button } from "@/components/ui/button";
import { AssetList } from "./assets/AssetList";
import { toast } from "sonner";

const DUST_THRESHOLD = 0.00001;

export const PersonalPortfolio: React.FC = () => {
  const { assets, setAssets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [forceRender, setForceRender] = useState(0);
  const [userImpact, setUserImpact] = useState({
    co2Neutralized: 1.2,
    treesContribution: 0.05,
    energyContribution: 3.5,
    hasEcoMode: false,
    rank: 246,
    totalUsers: 1240
  });
  
  // Filter assets with positive balances on every refresh trigger change
  const positiveBalanceAssets = React.useMemo(() => 
    assets.filter(asset => asset.amount > DUST_THRESHOLD),
    [assets, refreshTrigger, forceRender] // Add forceRender to dependencies
  );

  // Clean up dust assets after operations
  useEffect(() => {
    const dustAssets = assets.filter(asset => asset.amount > 0 && asset.amount <= DUST_THRESHOLD);
    if (dustAssets.length > 0) {
      console.log("Cleaning up dust assets:", dustAssets.map(a => a.symbol));
      const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD || asset.amount === 0);
      setAssets(cleanedAssets);
    }
  }, [assets, setAssets, refreshTrigger]);

  // Enhanced portfolio update listener with more aggressive refresh for swap operations
  useEffect(() => {
    const handlePortfolioUpdated = (event: Event) => {
      console.log("Portfolio update received in PersonalPortfolio");
      
      // Check if this was a swap operation
      if (event instanceof CustomEvent && 
          (event.detail?.source === 'swap-operation' || 
           event.detail?.source === 'swap-operation-complete')) {
        console.log("Swap operation detected, performing extra refresh steps");
        console.log("Swap details:", event.detail);
        
        // Show toast notification for successful swap
        toast.success(`Swap concluído: ${event.detail?.fromAmount} ${event.detail?.fromCrypto} → ${event.detail?.toCrypto}`, {
          duration: 3000,
        });
        
        // Immediate refresh
        refreshPrices();
        setForceRender(prev => prev + 1);
        
        // Force multiple refreshes with increasing delays
        setTimeout(() => {
          setRefreshTrigger(prev => prev + 1);
          console.log("First delayed refresh triggered after swap");
          
          // Another refresh after a slightly longer delay
          setTimeout(() => {
            setRefreshTrigger(prev => prev + 2);
            setForceRender(prev => prev + 1);
            console.log("Second delayed refresh triggered after swap");
            
            // Final refresh to ensure UI is fully updated
            setTimeout(() => {
              console.log("Final refresh after swap operation");
              setRefreshTrigger(prev => prev + 3);
              refreshPrices();
            }, 500);
          }, 300);
        }, 100);
      } else {
        // Standard refresh for other operations
        refreshPrices();
        setForceRender(prev => prev + 1);
        setRefreshTrigger(prev => prev + 1);
        
        setTimeout(() => {
          setRefreshTrigger(prev => prev + 1);
          console.log("Delayed portfolio refresh triggered");
        }, 500);
      }
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    return () => window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
  }, [refreshPrices]);

  // User impact data loading
  useEffect(() => {
    const simulatedDelay = setTimeout(() => {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        if (userData.ecoMode) {
          setUserImpact(prev => ({
            ...prev,
            hasEcoMode: true,
            co2Neutralized: prev.co2Neutralized * 1.5,
            treesContribution: prev.treesContribution * 1.5,
            energyContribution: prev.energyContribution * 1.5,
            rank: Math.max(prev.rank - 50, 1)
          }));
        }
      }
    }, 500);
    
    return () => clearTimeout(simulatedDelay);
  }, []);

  // Manual refresh handler with enhanced asset cleanup
  const handleRefreshPortfolio = () => {
    console.log("Manually refreshing portfolio display");
    
    // Clear cached chart data to force recalculation
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Trigger immediate refresh
    setRefreshTrigger(prev => prev + 1);
    
    // Clean up dust assets more aggressively on manual refresh
    const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
    if (cleanedAssets.length !== assets.length) {
      console.log("Filtered out dust assets:", 
        assets.filter(asset => asset.amount <= DUST_THRESHOLD).map(a => a.symbol));
      setAssets(cleanedAssets);
    }
    
    // Broadcast portfolio update event
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now(), source: 'manual-refresh' } 
    });
    window.dispatchEvent(refreshEvent);
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            Personal Portfolio
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefreshPortfolio}
              className="h-7 px-2"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              <span className="text-xs">Refresh</span>
            </Button>
            {userImpact.hasEcoMode && (
              <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30">
                <Leaf className="h-3 w-3 mr-1" /> WhAiLe Verde
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <AssetList assets={positiveBalanceAssets} prices={prices} />
      </CardContent>
    </Card>
  );
};

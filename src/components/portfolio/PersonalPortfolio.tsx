import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Leaf, RefreshCw } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Button } from "@/components/ui/button";
import { AssetList } from "./assets/AssetList";

import { LockedCollateralSection } from "./LockedCollateralSection";
import { OnchainBalanceIndicator } from "./OnchainBalanceIndicator";
import { LiquidityPositionsBlock } from "./LiquidityPositionsBlock";
import { ProtectedInvestmentBlock } from "./ProtectedInvestmentBlock";
import { RealYieldBlock } from "./RealYieldBlock";
import { MyLoansBlock } from "./MyLoansBlock";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { toast } from "sonner";

// Show ANY non-zero on-chain balance. Local-mode dust cleanup uses LOCAL_DUST.
const DUST_THRESHOLD = 0;
const LOCAL_DUST = 0.00001;

export const PersonalPortfolio: React.FC = () => {
  const { assets: localAssets, setAssets, borrowingPositions } = useWallet();
  // 🔒 UNIFICADO: Usar useUnifiedWallet como fonte única de verdade
  const { isConnected, walletType } = useUnifiedWallet();
  // 🔒 UNIFICADO: Usar useOnchainAssets que respeita a wallet ativa
  const { 
    assets: onchainAssets, 
    isLoading: isLoadingOnchain,
    pricesReady,
    balancesReady,
    lastUpdated,
    refresh: refreshOnchain 
  } = useOnchainAssets();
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

  // 🔒 REGRA: Sempre usar assets on-chain quando conectado (qualquer wallet)
  const assets = isConnected ? onchainAssets : localAssets;
  const onchainDisplayReady = !isConnected || (balancesReady && pricesReady);
  
  // Filter assets: on-chain shows ANY > 0; local mode hides dust under LOCAL_DUST
  const positiveBalanceAssets = React.useMemo(() => {
    const threshold = isConnected ? DUST_THRESHOLD : LOCAL_DUST;
    const validAssets = assets.filter(asset => asset.amount > threshold);
    console.log(`[PersonalPortfolio] Assets (${walletType}):`, validAssets.map(a => `${a.symbol}: ${a.amount}`));
    return validAssets;
  }, [assets, refreshTrigger, forceRender, walletType, isConnected]);

  // Clean up dust assets after operations (only for local assets)
  useEffect(() => {
    if (isConnected) return; // Skip for on-chain mode
    
    const dustAssets = localAssets.filter(asset => asset.amount > 0 && asset.amount <= LOCAL_DUST);
    if (dustAssets.length > 0) {
      console.log("Cleaning up dust assets:", dustAssets.map(a => a.symbol));
      const cleanedAssets = localAssets.filter(asset => asset.amount > LOCAL_DUST || asset.amount === 0);
      setAssets(cleanedAssets);
    }
  }, [localAssets, setAssets, refreshTrigger, isConnected]);

  // Clean up orphaned collateral when borrowing positions change
  useEffect(() => {
    const activeBorrowingIds = borrowingPositions.map(p => p.id);
    collateralManagementService.cleanupOrphanedCollateral(activeBorrowingIds);
  }, [borrowingPositions]);

  // Enhanced portfolio update listener with a more aggressive refresh strategy
  useEffect(() => {
    const handlePortfolioUpdated = (event: Event) => {
      console.log("Portfolio update received in PersonalPortfolio");
      
      // Check if this was a swap operation
      if (event instanceof CustomEvent) {
        console.log("Event details:", event.detail);
        
        // For swap operations, perform a more aggressive refresh sequence
        if (event.detail?.source === 'swap-operation-complete' || 
            event.detail?.source === 'swap-operation' ||
            event.detail?.fullSwap === true) {
          
          console.log("⚠️ Swap operation detected, performing full refresh sequence");
          
          // Show a toast notification for successful swap
          if (event.detail?.fromCrypto && event.detail?.toCrypto) {
            toast.success(`Swap concluído: ${event.detail?.fromAmount} ${event.detail?.fromCrypto} → ${event.detail?.toCrypto}`, {
              duration: 5000,
            });
          }
          
          // Multi-stage refresh sequence for swap operations
          // Immediate refresh
          refreshPrices();
          setForceRender(prev => prev + 1);
          
          // First delayed refresh (very short delay)
          setTimeout(() => {
            // Filter out any potential dust assets from the previous operation (local only)
            if (!isConnected && assets.some(a => a.amount <= LOCAL_DUST)) {
              const cleanedAssets = assets.filter(asset => asset.amount > LOCAL_DUST);
              console.log("First delayed refresh: Removing dust assets", 
                assets.filter(a => a.amount <= LOCAL_DUST).map(a => a.symbol));
              setAssets(cleanedAssets);
            }
            
            setRefreshTrigger(prev => prev + 1);
            console.log("First delayed refresh triggered");
            
            // Second delayed refresh 
            setTimeout(() => {
              setRefreshTrigger(prev => prev + 1);
              setForceRender(prev => prev + 1);
              refreshPrices();
              console.log("Second delayed refresh with price update triggered");
              
              // Final refresh to ensure UI is fully updated
              setTimeout(() => {
                if (isConnected) return;
                const cleanedAssets = assets.filter(asset => asset.amount > LOCAL_DUST);
                
                // Only update if there's a change needed
                if (cleanedAssets.length !== assets.length) {
                  console.log("Final dust cleanup:", 
                    assets.filter(a => a.amount <= LOCAL_DUST).map(a => a.symbol));
                  setAssets(cleanedAssets);
                }
                
                console.log("Final delayed refresh triggered");
                setRefreshTrigger(prev => prev + 1);
                refreshPrices();
              }, 300);
            }, 150);
          }, 50);
        } else {
          // Standard refresh for other operations
          refreshPrices();
          setForceRender(prev => prev + 1);
          setRefreshTrigger(prev => prev + 1);
          
          setTimeout(() => {
            setRefreshTrigger(prev => prev + 1);
            console.log("Delayed portfolio refresh triggered");
          }, 300);
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
    };
  }, [assets, refreshPrices, setAssets]);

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
  const handleRefreshPortfolio = async () => {
    console.log("Manually refreshing portfolio display");
    
    // Se conectado, atualizar saldos on-chain
    if (isConnected) {
      await refreshOnchain();
    }
    
    // Clear cached chart data to force recalculation
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Trigger immediate refresh
    setRefreshTrigger(prev => prev + 1);
    
    // Clean up dust assets more aggressively on manual refresh (only for local mode)
    if (!isConnected) {
      const cleanedAssets = localAssets.filter(asset => asset.amount > LOCAL_DUST);
      if (cleanedAssets.length !== localAssets.length) {
        console.log("Filtered out dust assets:", 
          localAssets.filter(asset => asset.amount <= LOCAL_DUST).map(a => a.symbol));
        setAssets(cleanedAssets);
      }
    }
    
    // Broadcast portfolio update event
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now(), source: 'manual-refresh' } 
    });
    window.dispatchEvent(refreshEvent);
  };

  return (
    <div className="space-y-4">
      <Card className="bg-card shadow-md border-green-800/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center">
              Personal Portfolio
            </CardTitle>
            <div className="flex items-center gap-2">
              <OnchainBalanceIndicator 
                isLoading={isLoadingOnchain}
                lastUpdated={lastUpdated}
                onRefresh={refreshOnchain}
              />
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleRefreshPortfolio}
                className="h-7 px-2"
                disabled={isLoadingOnchain}
              >
                <RefreshCw className={`h-3 w-3 mr-1 ${isLoadingOnchain ? 'animate-spin' : ''}`} />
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
          {isConnected && !balancesReady ? (
            <div className="space-y-4" aria-label="Carregando ativos reais">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : (
            // Render tokens as soon as balances arrive; per-asset USD/BRL values
            // fill in as prices resolve (no full-list skeleton gate on prices).
            <AssetList assets={positiveBalanceAssets} prices={prices} />
          )}
        </CardContent>
      </Card>
      
      {/* Active Kamino lending/borrow positions */}
      <MyLoansBlock />

      {/* Liquidity positions */}
      <LiquidityPositionsBlock />


      {/* Renda Real positions (Kamino, Maple) */}
      <RealYieldBlock />

      {/* Protected Investment position */}
      <ProtectedInvestmentBlock />


      {/* Show locked collateral */}
      <LockedCollateralSection />
    </div>
  );
};

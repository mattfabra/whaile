import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronRight } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { calculateAccumulatedInterest } from "@/services/crypto/lending/calculations";
import { borrowingCalculations } from "@/contexts/wallet/hooks/borrowing/borrowingCalculations";

import { LendingDialog } from "@/components/lending/LendingDialog";
import { useNavigate } from "react-router-dom";

// Helper function to format values with exactly 2 decimal places
const formatValue = (amount: number): string => {
  return amount.toFixed(2);
};

export const BalanceBreakdown: React.FC = () => {
  const navigate = useNavigate();
  const { assets, stakingPositions, lendingPositions, borrowingPositions } = useWallet();
  const { isConnected } = useUnifiedWallet();
  const { assets: onchainAssets, pricesReady, balancesReady } = useOnchainAssets();
  const { prices } = useCryptoPrices();
  const effectiveAssets = isConnected ? onchainAssets : assets;
  const effectiveStakingPositions = isConnected ? [] : stakingPositions;
  const effectiveLendingPositions = isConnected ? [] : lendingPositions;
  const effectiveBorrowingPositions = isConnected ? [] : borrowingPositions;
  
  // Dialog states
  const [stakingDialogOpen, setStakingDialogOpen] = useState(false);
  const [lendingDialogOpen, setLendingDialogOpen] = useState(false);

  // Calculate total portfolio value including all positions
  let totalPortfolioValue = 0;
  let availableValue = 0;
  let stakingValue = 0;
  let lendingValue = 0;
  let borrowingValue = 0;
  let totalCollateralValue = 0;

  console.log("🔍 [BREAKDOWN] Starting calculation with:", {
    assets: effectiveAssets.length,
    stakingPositions: effectiveStakingPositions?.length || 0,
    lendingPositions: effectiveLendingPositions?.length || 0,
    borrowingPositions: effectiveBorrowingPositions?.length || 0
  });

  if (isConnected && (!balancesReady || !pricesReady)) {
    return null;
  }

  // Calculate value from wallet assets (available balance)
  effectiveAssets.forEach(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    const currentPrice = priceData ? priceData.price : (asset.symbol.toUpperCase() === "USDT" ? 1 : 0);
    
    const assetValue = asset.amount * currentPrice;
    totalPortfolioValue += assetValue;
    
    const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
    const availableAmount = Math.max(0, asset.amount - lockedAmount);
    const availableAssetValue = availableAmount * currentPrice;
    availableValue += availableAssetValue;
    
    console.log(`💰 [BREAKDOWN] Asset ${asset.symbol}: ${asset.amount} × $${currentPrice} = $${assetValue} (available: $${availableAssetValue})`);
  });

  // Calculate staking value (these are assets moved from wallet to staking)
  if (effectiveStakingPositions && effectiveStakingPositions.length > 0) {
    effectiveStakingPositions.forEach(position => {
      // Skip positions with invalid asset data
      if (!position.asset) {
        console.warn("⚠️ [BREAKDOWN] Skipping staking position with undefined asset:", position);
        return;
      }
      
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      const positionValue = position.amount * currentPrice;
      stakingValue += positionValue;
      totalPortfolioValue += positionValue;
      
      console.log(`🎯 [BREAKDOWN] Staking ${position.asset}: ${position.amount} × $${currentPrice} = $${positionValue}`);
    });
  }

  // Calculate lending value (principal + accrued interest)
  if (effectiveLendingPositions && effectiveLendingPositions.length > 0) {
    effectiveLendingPositions.forEach(position => {
      // Skip positions with invalid asset data
      if (!position.asset) {
        console.warn("⚠️ [BREAKDOWN] Skipping lending position with undefined asset:", position);
        return;
      }
      
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      
      const currentInterest = calculateAccumulatedInterest(position);
      const totalPositionValue = (position.amount + currentInterest) * currentPrice;
      lendingValue += totalPositionValue;
      totalPortfolioValue += totalPositionValue;
      
      console.log(`📈 [BREAKDOWN] Lending ${position.asset}: ${position.amount + currentInterest} × $${currentPrice} = $${totalPositionValue}`);
    });
  }

  // Calculate borrowing value (debt amount) and collateral value
  if (effectiveBorrowingPositions && effectiveBorrowingPositions.length > 0) {
    effectiveBorrowingPositions.forEach(position => {
      // Skip positions with invalid asset data
      if (!position.asset) {
        console.warn("⚠️ [BREAKDOWN] Skipping borrowing position with undefined asset:", position);
        return;
      }
      
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      
      const totalDebt = borrowingCalculations.calculateTotalDebt(position.amount, position.interest);
      const debtValue = totalDebt * currentPrice;
      borrowingValue += debtValue;
      
      // Calculate collateral value - also check if collateral asset exists
      if (position.collateral?.asset) {
        const collateralPriceData = prices.find(p => p.symbol.toUpperCase() === position.collateral.asset.toUpperCase());
        const collateralPrice = collateralPriceData ? collateralPriceData.price : (position.collateral.asset.toUpperCase() === "USDT" ? 1 : 0);
        const collateralValue = position.collateral.amount * collateralPrice;
        totalCollateralValue += collateralValue;
        
        console.log(`💳 [BREAKDOWN] Borrowing ${position.asset}: ${totalDebt} × $${currentPrice} = $${debtValue}`);
        console.log(`🔒 [BREAKDOWN] Collateral ${position.collateral.asset}: ${position.collateral.amount} × $${collateralPrice} = $${collateralValue}`);
      } else {
        console.warn("⚠️ [BREAKDOWN] Borrowing position has invalid collateral data:", position);
        console.log(`💳 [BREAKDOWN] Borrowing ${position.asset}: ${totalDebt} × $${currentPrice} = $${debtValue}`);
      }
    });
  }

  // Total blocked value includes only staking and lending (not collateral separately)
  const totalBlockedValue = stakingValue + lendingValue;
  
  const availablePercentage = totalPortfolioValue > 0 ? (availableValue / totalPortfolioValue) * 100 : 0;
  const blockedPercentage = totalPortfolioValue > 0 ? (totalBlockedValue / totalPortfolioValue) * 100 : 0;

  console.log("📊 [BREAKDOWN] Final calculations:", {
    totalPortfolioValue: formatValue(totalPortfolioValue),
    availableValue: formatValue(availableValue),
    stakingValue: formatValue(stakingValue),
    lendingValue: formatValue(lendingValue),
    borrowingValue: formatValue(borrowingValue),
    totalCollateralValue: formatValue(totalCollateralValue),
    totalBlockedValue: formatValue(totalBlockedValue),
    availablePercentage: formatValue(availablePercentage),
    blockedPercentage: formatValue(blockedPercentage)
  });

  const handleOpenStakingDialog = () => {
    console.log("🔄 [BREAKDOWN] Opening staking dialog");
    setStakingDialogOpen(true);
  };

  const handleOpenLendingDialog = () => {
    console.log("🔄 [BREAKDOWN] Opening lending dialog");
    setLendingDialogOpen(true);
  };

  if (totalPortfolioValue === 0) {
    return null;
  }

  return (
    <>
      <Card className="bg-card shadow-sm border-0 mt-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium">Breakdown do Portfolio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">

          {/* Clean Transparent Card Grid */}
          <div className="grid grid-cols-1 gap-4 mt-6">
            {/* Available Balance - Clean and Transparent */}
            <div className="p-5 rounded-xl border border-border/40 hover:border-border/60 transition-all duration-200 bg-transparent">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">💰</span>
                <span className="text-sm font-medium text-foreground">Disponível</span>
              </div>
              <div className="text-3xl font-bold text-foreground mb-2">
                ${formatValue(availableValue)}
              </div>
              <div className="text-xs text-muted-foreground">
                Livre para usar
              </div>
            </div>
            
            {/* Staking - Interactive and Clean */}
            {stakingValue > 0 && (
              <div 
                className="p-5 rounded-xl border border-border/40 hover:border-border/60 cursor-pointer hover:bg-muted/20 transition-all duration-200 group bg-transparent"
                onClick={handleOpenStakingDialog}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🎯</span>
                    <span className="text-sm font-medium text-foreground">Staking</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-3xl font-bold text-foreground mb-2">
                  ${formatValue(stakingValue)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {effectiveStakingPositions.length === 1 
                    ? `${effectiveStakingPositions[0].asset} gerando renda`
                    : `${effectiveStakingPositions.length} ativos gerando renda`
                  }
                </div>
              </div>
            )}
            
            {/* Lending - Premium Feel */}
            {lendingValue > 0 && (
              <div 
                className="p-5 rounded-xl border border-border/40 hover:border-border/60 cursor-pointer hover:bg-muted/20 transition-all duration-200 group bg-transparent"
                onClick={handleOpenLendingDialog}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💎</span>
                    <span className="text-sm font-medium text-foreground">Empréstimos</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-3xl font-bold text-foreground mb-2">
                  ${formatValue(lendingValue)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {effectiveLendingPositions.length === 1 
                    ? `${effectiveLendingPositions[0].asset} gerando juros`
                    : `${effectiveLendingPositions.length} empréstimos ativos`
                  }
                </div>
              </div>
            )}

            {/* Financing - Security Focus */}
            {borrowingValue > 0 && (
              <div 
                className="p-5 rounded-xl border border-border/40 hover:border-border/60 cursor-pointer hover:bg-muted/20 transition-all duration-200 group bg-transparent"
                onClick={handleOpenLendingDialog}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🔐</span>
                    <span className="text-sm font-medium text-foreground">Financiamento</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
                
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">
                      Garantia do empréstimo
                    </div>
                    <div className="text-3xl font-bold text-foreground">
                      ${formatValue(totalCollateralValue)}
                    </div>
                  </div>
                  
                  <div className="pt-3 border-t border-border/40">
                    <div className="text-xs text-muted-foreground/70">
                      Saldo devedor: ${formatValue(borrowingValue)}
                    </div>
                  </div>
                </div>
                
                <div className="text-xs text-muted-foreground mt-3">
                  {effectiveBorrowingPositions.length === 1 
                    ? `Financiamento de ${effectiveBorrowingPositions[0].asset}`
                    : `${effectiveBorrowingPositions.length} financiamentos ativos`
                  }
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Lending Dialog */}
      <Dialog open={lendingDialogOpen} onOpenChange={setLendingDialogOpen}>
        <LendingDialog />
      </Dialog>
    </>
  );
};

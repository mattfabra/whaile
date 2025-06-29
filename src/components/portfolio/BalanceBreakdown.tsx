import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Info, ChevronRight } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { calculateAccumulatedInterest } from "@/services/crypto/lending/calculations";
import { borrowingCalculations } from "@/contexts/wallet/hooks/borrowing/borrowingCalculations";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingDialog } from "@/components/lending/LendingDialog";
import { useNavigate } from "react-router-dom";

// Helper function to format values with exactly 2 decimal places
const formatValue = (amount: number): string => {
  return amount.toFixed(2);
};

export const BalanceBreakdown: React.FC = () => {
  const navigate = useNavigate();
  const { assets, stakingPositions, lendingPositions, borrowingPositions } = useWallet();
  const { prices } = useCryptoPrices();
  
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
    assets: assets.length,
    stakingPositions: stakingPositions?.length || 0,
    lendingPositions: lendingPositions?.length || 0,
    borrowingPositions: borrowingPositions?.length || 0
  });

  // Calculate value from wallet assets (available balance)
  assets.forEach(asset => {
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
  if (stakingPositions && stakingPositions.length > 0) {
    stakingPositions.forEach(position => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      const positionValue = position.amount * currentPrice;
      stakingValue += positionValue;
      totalPortfolioValue += positionValue;
      
      console.log(`🎯 [BREAKDOWN] Staking ${position.asset}: ${position.amount} × $${currentPrice} = $${positionValue}`);
    });
  }

  // Calculate lending value (principal + accrued interest)
  if (lendingPositions && lendingPositions.length > 0) {
    lendingPositions.forEach(position => {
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
  if (borrowingPositions && borrowingPositions.length > 0) {
    borrowingPositions.forEach(position => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      
      const totalDebt = borrowingCalculations.calculateTotalDebt(position.amount, position.interest);
      const debtValue = totalDebt * currentPrice;
      borrowingValue += debtValue;
      
      // Calculate collateral value
      const collateralPriceData = prices.find(p => p.symbol.toUpperCase() === position.collateral.asset.toUpperCase());
      const collateralPrice = collateralPriceData ? collateralPriceData.price : (position.collateral.asset.toUpperCase() === "USDT" ? 1 : 0);
      const collateralValue = position.collateral.amount * collateralPrice;
      totalCollateralValue += collateralValue;
      
      console.log(`💳 [BREAKDOWN] Borrowing ${position.asset}: ${totalDebt} × $${currentPrice} = $${debtValue}`);
      console.log(`🔒 [BREAKDOWN] Collateral ${position.collateral.asset}: ${position.collateral.amount} × $${collateralPrice} = $${collateralValue}`);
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
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-medium">Breakdown do Portfolio</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-4 w-4 text-muted-foreground/60" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Visualize como seu dinheiro está distribuído</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Simplified Progress Section */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Distribuição</span>
              <span className="text-sm font-medium">${formatValue(totalPortfolioValue)}</span>
            </div>
            <Progress value={availablePercentage} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>💰 {formatValue(availablePercentage)}%</span>
              <span>🔒 {formatValue(blockedPercentage)}%</span>
            </div>
          </div>

          {/* Clean Card Grid */}
          <div className="grid grid-cols-1 gap-3 mt-6">
            {/* Available Balance - Clean and Simple */}
            <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/30 dark:border-emerald-800/30">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xl">💰</span>
                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Disponível</span>
              </div>
              <div className="text-2xl font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                ${formatValue(availableValue)}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400/80">
                Livre para usar
              </div>
            </div>
            
            {/* Staking - Interactive and Clear */}
            {stakingValue > 0 && (
              <div 
                className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/30 dark:border-blue-800/30 cursor-pointer hover:bg-blue-50/80 dark:hover:bg-blue-950/30 transition-all duration-200 group"
                onClick={handleOpenStakingDialog}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🎯</span>
                    <span className="text-sm font-medium text-blue-700 dark:text-blue-400">Staking</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-blue-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-blue-800 dark:text-blue-300 mb-1">
                  ${formatValue(stakingValue)}
                </div>
                <div className="text-xs text-blue-600 dark:text-blue-400/80">
                  {stakingPositions.length === 1 
                    ? `${stakingPositions[0].asset} gerando renda`
                    : `${stakingPositions.length} ativos gerando renda`
                  }
                </div>
              </div>
            )}
            
            {/* Lending - Premium Feel */}
            {lendingValue > 0 && (
              <div 
                className="p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200/30 dark:border-purple-800/30 cursor-pointer hover:bg-purple-50/80 dark:hover:bg-purple-950/30 transition-all duration-200 group"
                onClick={handleOpenLendingDialog}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">💎</span>
                    <span className="text-sm font-medium text-purple-700 dark:text-purple-400">Empréstimos</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-purple-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl font-bold text-purple-800 dark:text-purple-300 mb-1">
                  ${formatValue(lendingValue)}
                </div>
                <div className="text-xs text-purple-600 dark:text-purple-400/80">
                  {lendingPositions.length === 1 
                    ? `${lendingPositions[0].asset} gerando juros`
                    : `${lendingPositions.length} empréstimos ativos`
                  }
                </div>
              </div>
            )}

            {/* Financing - Security Focus */}
            {borrowingValue > 0 && (
              <div 
                className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200/30 dark:border-amber-800/30 cursor-pointer hover:bg-amber-50/80 dark:hover:bg-amber-950/30 transition-all duration-200 group"
                onClick={handleOpenLendingDialog}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🔐</span>
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-400">Financiamento</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
                
                <div className="space-y-2">
                  <div>
                    <div className="text-xs text-amber-600 dark:text-amber-400/80 mb-1">
                      Garantia do empréstimo
                    </div>
                    <div className="text-2xl font-bold text-amber-800 dark:text-amber-300">
                      ${formatValue(totalCollateralValue)}
                    </div>
                  </div>
                  
                  <div className="pt-2 border-t border-amber-200/40 dark:border-amber-800/40">
                    <div className="text-xs text-amber-600/70 dark:text-amber-400/60">
                      Saldo devedor: ${formatValue(borrowingValue)}
                    </div>
                  </div>
                </div>
                
                <div className="text-xs text-amber-600 dark:text-amber-400/80 mt-2">
                  {borrowingPositions.length === 1 
                    ? `Financiamento de ${borrowingPositions[0].asset}`
                    : `${borrowingPositions.length} financiamentos ativos`
                  }
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Staking Dialog */}
      <Dialog open={stakingDialogOpen} onOpenChange={setStakingDialogOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Staking 🎯</DialogTitle>
          </DialogHeader>
          <StakingCard isInDialog={true} showAlert={false} />
        </DialogContent>
      </Dialog>

      {/* Lending Dialog */}
      <Dialog open={lendingDialogOpen} onOpenChange={setLendingDialogOpen}>
        <LendingDialog />
      </Dialog>
    </>
  );
};

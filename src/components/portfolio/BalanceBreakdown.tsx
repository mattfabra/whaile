
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Info, Target, TrendingUp, ChevronRight, Briefcase } from "lucide-react";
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
      <Card className="bg-card shadow-md border-green-800/20 mt-4">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Breakdown do Portfolio</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-4 w-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Disponível: Saldo livre para operações</p>
                  <p>Bloqueado: Ativos em staking e empréstimos</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Progress bar visual */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Distribuição de Saldo</span>
                <span>Total: ${formatValue(totalPortfolioValue)}</span>
              </div>
              <Progress value={availablePercentage} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Disponível: {formatValue(availablePercentage)}%</span>
                <span>Bloqueado: {formatValue(blockedPercentage)}%</span>
              </div>
            </div>

            {/* Detailed breakdown */}
            <div className="grid grid-cols-1 gap-3">
              {/* Available Balance */}
              <div className="p-3 bg-green-500/10 rounded-md">
                <div className="text-sm font-medium text-green-400">💰 Disponível</div>
                <div className="text-lg font-bold">${formatValue(availableValue)}</div>
                <div className="text-xs text-muted-foreground">Livre para operações</div>
              </div>
              
              {/* Staking Assets */}
              {stakingValue > 0 && (
                <div 
                  className="p-3 bg-blue-500/10 rounded-md cursor-pointer hover:bg-blue-500/20 transition-colors border border-blue-500/20 hover:border-blue-500/40"
                  onClick={handleOpenStakingDialog}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-blue-400" />
                      <div className="text-sm font-medium text-blue-400">🔒 Bloqueado em Staking</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-blue-400" />
                  </div>
                  <div className="text-lg font-bold">${formatValue(stakingValue)}</div>
                  <div className="text-xs text-muted-foreground mb-1">
                    {stakingPositions.length === 1 
                      ? `${stakingPositions[0].asset} gerando rendimento`
                      : `🎯 Diversificado em ${stakingPositions.length} moedas`
                    }
                  </div>
                  <div className="text-xs text-blue-300 font-medium">
                    {stakingPositions.length === 1 
                      ? 'Rendimento ativo, vá para a seção para acompanhar'
                      : 'Portfolio diversificado gerando rendimentos'
                    }
                  </div>
                </div>
              )}
              
              {/* Lending Positions */}
              {lendingValue > 0 && (
                <div 
                  className="p-3 bg-purple-500/10 rounded-md cursor-pointer hover:bg-purple-500/20 transition-colors border border-purple-500/20 hover:border-purple-500/40"
                  onClick={handleOpenLendingDialog}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-purple-400" />
                      <div className="text-sm font-medium text-purple-400">🔒 Bloqueado em Empréstimos</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-purple-400" />
                  </div>
                  <div className="text-lg font-bold">${formatValue(lendingValue)}</div>
                  <div className="text-xs text-muted-foreground mb-1">
                    {lendingPositions.length === 1 
                      ? `${lendingPositions[0].asset} gerando juros`
                      : `💎 Portfolio de ${lendingPositions.length} empréstimos`
                    }
                  </div>
                  <div className="text-xs text-purple-300 font-medium">
                    {lendingPositions.length === 1 
                      ? 'Empréstimo ativo gerando renda passiva'
                      : 'Renda passiva diversificada e ativa'
                    }
                  </div>
                </div>
              )}

              {/* Borrowing Positions - consolidated financing information with collateral highlighted */}
              {borrowingValue > 0 && (
                <div 
                  className="p-3 bg-orange-500/10 rounded-md cursor-pointer hover:bg-orange-500/20 transition-colors border border-orange-500/20 hover:border-orange-500/40"
                  onClick={handleOpenLendingDialog}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-orange-400" />
                      <div className="text-sm font-medium text-orange-400">💳 Financiamento</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-orange-400" />
                  </div>
                  
                  {/* Collateral value highlighted */}
                  <div className="text-xl font-bold text-orange-200 mb-1">${formatValue(totalCollateralValue)}</div>
                  <div className="text-xs text-orange-300 mb-2 font-medium">Colateral bloqueado</div>
                  
                  {/* Debt value in secondary position */}
                  <div className="text-sm text-orange-300/80 mb-2">
                    Saldo devedor: ${formatValue(borrowingValue)}
                  </div>
                  
                  <div className="text-xs text-muted-foreground mb-2">
                    {borrowingPositions.length === 1 
                      ? `Financiamento de ${borrowingPositions[0].asset}`
                      : `🏦 ${borrowingPositions.length} financiamentos ativos`
                    }
                  </div>
                  
                  <div className="text-xs text-orange-200 leading-relaxed">
                    💼 {borrowingPositions.length === 1 
                      ? 'Este valor está bloqueado como garantia do seu empréstimo ativo.'
                      : 'Valores bloqueados como garantia dos seus empréstimos diversificados.'
                    }
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Staking Dialog */}
      <Dialog open={stakingDialogOpen} onOpenChange={setStakingDialogOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Staking 🔒</DialogTitle>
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

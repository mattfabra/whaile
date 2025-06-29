
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, Target, Lock, TrendingUp, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { calculateAccumulatedInterest } from "@/services/crypto/lending/calculations";

// Helper function to format values with exactly 2 decimal places
const formatValue = (amount: number): string => {
  return amount.toFixed(2);
};

export const BalanceBreakdown: React.FC = () => {
  const navigate = useNavigate();
  const { assets, stakingPositions, lendingPositions } = useWallet();
  const { prices } = useCryptoPrices();

  // Calculate total portfolio value including all positions
  let totalPortfolioValue = 0;
  let availableValue = 0;
  let stakingValue = 0;
  let lendingValue = 0;
  let collateralValue = 0;

  console.log("🔍 [BREAKDOWN] Starting calculation with:", {
    assets: assets.length,
    stakingPositions: stakingPositions?.length || 0,
    lendingPositions: lendingPositions?.length || 0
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

  // Calculate collateral value
  collateralValue = collateralManagementService.getTotalLockedValue(prices);
  
  // Total blocked value includes staking, lending, and collateral
  const totalBlockedValue = stakingValue + lendingValue + collateralValue;
  
  const availablePercentage = totalPortfolioValue > 0 ? (availableValue / totalPortfolioValue) * 100 : 0;
  const blockedPercentage = totalPortfolioValue > 0 ? (totalBlockedValue / totalPortfolioValue) * 100 : 0;

  console.log("📊 [BREAKDOWN] Final calculations:", {
    totalPortfolioValue: formatValue(totalPortfolioValue),
    availableValue: formatValue(availableValue),
    stakingValue: formatValue(stakingValue),
    lendingValue: formatValue(lendingValue),
    collateralValue: formatValue(collateralValue),
    totalBlockedValue: formatValue(totalBlockedValue),
    availablePercentage: formatValue(availablePercentage),
    blockedPercentage: formatValue(blockedPercentage)
  });

  const handleNavigateToStaking = () => {
    console.log("🔄 [BREAKDOWN] Navigating to staking page");
    navigate('/staking');
  };

  const handleNavigateToLending = () => {
    console.log("🔄 [BREAKDOWN] Navigating to lending page");
    navigate('/lending');
  };

  if (totalPortfolioValue === 0) {
    return null;
  }

  return (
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
                <p>Bloqueado: Ativos em staking, empréstimos e colateral</p>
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
            
            {/* Staking Assets - show even if small amount to indicate blocked status */}
            {stakingValue > 0 && (
              <div 
                className="p-3 bg-blue-500/10 rounded-md cursor-pointer hover:bg-blue-500/20 transition-colors border border-blue-500/20 hover:border-blue-500/40"
                onClick={handleNavigateToStaking}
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
                  {stakingPositions.length} posição{stakingPositions.length !== 1 ? 'ões' : ''} ativa{stakingPositions.length !== 1 ? 's' : ''}
                </div>
                <div className="text-xs text-blue-300 font-medium">
                  Vá para a seção de staking para ver suas posições
                </div>
              </div>
            )}
            
            {/* Lending Positions - only show if user has lending positions */}
            {lendingValue > 0 && (
              <div 
                className="p-3 bg-purple-500/10 rounded-md cursor-pointer hover:bg-purple-500/20 transition-colors border border-purple-500/20 hover:border-purple-500/40"
                onClick={handleNavigateToLending}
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
                  {lendingPositions.length} posição{lendingPositions.length !== 1 ? 'ões' : ''} gerando juros
                </div>
                <div className="text-xs text-purple-300 font-medium">
                  Clique aqui para gerenciar suas posições de empréstimo
                </div>
              </div>
            )}
            
            {/* Collateral Assets - only show if user has collateral locked */}
            {collateralValue > 0 && (
              <div className="p-3 bg-orange-500/10 rounded-md">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-orange-400" />
                  <div className="text-sm font-medium text-orange-400">🔒 Bloqueado como Colateral</div>
                </div>
                <div className="text-lg font-bold">${formatValue(collateralValue)}</div>
                <div className="text-xs text-muted-foreground">Garantia de empréstimos ativos</div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

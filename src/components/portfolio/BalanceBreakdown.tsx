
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

  // Calculate total portfolio value
  let totalValue = 0;
  let availableValue = 0;

  assets.forEach(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    const currentPrice = priceData ? priceData.price : (asset.symbol.toUpperCase() === "USDT" ? 1 : 0);
    
    const assetValue = asset.amount * currentPrice;
    totalValue += assetValue;
    
    const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
    const availableAmount = Math.max(0, asset.amount - lockedAmount);
    availableValue += availableAmount * currentPrice;
  });

  // Calculate staking value
  let stakingValue = 0;
  if (stakingPositions && stakingPositions.length > 0) {
    stakingPositions.forEach(position => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      stakingValue += position.amount * currentPrice;
    });
  }

  // Calculate lending value (principal + accrued interest)
  let lendingValue = 0;
  if (lendingPositions && lendingPositions.length > 0) {
    lendingPositions.forEach(position => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
      const currentPrice = priceData ? priceData.price : (position.asset.toUpperCase() === "USDT" ? 1 : 0);
      
      // Calculate current interest for this position
      const currentInterest = calculateAccumulatedInterest(position);
      const totalPositionValue = (position.amount + currentInterest) * currentPrice;
      lendingValue += totalPositionValue;
    });
  }

  // Calculate collateral value
  const collateralValue = collateralManagementService.getTotalLockedValue(prices);
  
  // Total blocked value includes staking, lending, and collateral
  const totalBlockedValue = stakingValue + lendingValue + collateralValue;
  
  // Update total portfolio to include lending
  const adjustedTotalValue = totalValue + lendingValue;
  
  const availablePercentage = adjustedTotalValue > 0 ? (availableValue / adjustedTotalValue) * 100 : 0;
  const blockedPercentage = adjustedTotalValue > 0 ? (totalBlockedValue / adjustedTotalValue) * 100 : 0;

  const handleNavigateToStaking = () => {
    console.log("🔄 [BREAKDOWN] Navigating to staking page");
    navigate('/staking');
  };

  const handleNavigateToLending = () => {
    console.log("🔄 [BREAKDOWN] Navigating to lending page");
    navigate('/lending');
  };

  if (adjustedTotalValue === 0) {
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
              <span>Total: ${formatValue(adjustedTotalValue)}</span>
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
            
            {/* Lending Positions - only show if user has lending positions */}
            {lendingValue > 0 && (
              <div 
                className="p-3 bg-purple-500/10 rounded-md cursor-pointer hover:bg-purple-500/20 transition-colors border border-purple-500/20 hover:border-purple-500/40"
                onClick={handleNavigateToLending}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-purple-400" />
                    <div className="text-sm font-medium text-purple-400">Você tem ativos Emprestados</div>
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
            
            {/* Staking Assets - only show if user has staking positions */}
            {stakingValue > 0 && (
              <div 
                className="p-3 bg-blue-500/10 rounded-md cursor-pointer hover:bg-blue-500/20 transition-colors border border-blue-500/20 hover:border-blue-500/40"
                onClick={handleNavigateToStaking}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-blue-400" />
                    <div className="text-sm font-medium text-blue-400">Você tem ativos em Staking</div>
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
            
            {/* Collateral Assets - only show if user has collateral locked */}
            {collateralValue > 0 && (
              <div className="p-3 bg-orange-500/10 rounded-md">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-orange-400" />
                  <div className="text-sm font-medium text-orange-400">Você tem ativos como Colateral de Empréstimos</div>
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

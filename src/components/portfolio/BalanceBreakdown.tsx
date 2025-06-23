
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, Target, Lock } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { formatDecimal } from "@/lib/utils";

export const BalanceBreakdown: React.FC = () => {
  const { assets, stakingPositions } = useWallet();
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

  // Calculate collateral value
  const collateralValue = collateralManagementService.getTotalLockedValue(prices);
  
  // Total blocked value includes both staking and collateral
  const totalBlockedValue = stakingValue + collateralValue;
  
  const availablePercentage = totalValue > 0 ? (availableValue / totalValue) * 100 : 0;
  const blockedPercentage = totalValue > 0 ? (totalBlockedValue / totalValue) * 100 : 0;

  if (totalValue === 0) {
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
                <p>Bloqueado: Ativos em staking + colateral</p>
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
              <span>Total: ${formatDecimal(totalValue, 2)}</span>
            </div>
            <Progress value={availablePercentage} className="h-3" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Disponível: {formatDecimal(availablePercentage, 1)}%</span>
              <span>Bloqueado: {formatDecimal(blockedPercentage, 1)}%</span>
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="grid grid-cols-1 gap-3">
            {/* Available Balance */}
            <div className="p-3 bg-green-500/10 rounded-md">
              <div className="text-sm font-medium text-green-400">💰 Disponível</div>
              <div className="text-lg font-bold">${formatDecimal(availableValue, 2)}</div>
              <div className="text-xs text-muted-foreground">Livre para operações</div>
            </div>
            
            {/* Staking Assets - only show if user has staking positions */}
            {stakingValue > 0 && (
              <div className="p-3 bg-blue-500/10 rounded-md">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-400" />
                  <div className="text-sm font-medium text-blue-400">Você tem ativos em Staking</div>
                </div>
                <div className="text-lg font-bold">${formatDecimal(stakingValue, 2)}</div>
                <div className="text-xs text-muted-foreground">
                  {stakingPositions.length} posição{stakingPositions.length !== 1 ? 'ões' : ''} ativa{stakingPositions.length !== 1 ? 's' : ''}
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
                <div className="text-lg font-bold">${formatDecimal(collateralValue, 2)}</div>
                <div className="text-xs text-muted-foreground">Garantia de empréstimos ativos</div>
              </div>
            )}
          </div>

          {/* Asset-by-asset breakdown if there are locked assets */}
          {totalBlockedValue > 0 && (
            <div className="pt-2 border-t">
              <div className="text-sm font-medium mb-2">Detalhes por Ativo:</div>
              <div className="space-y-1">
                {assets.map(asset => {
                  const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
                  const availableAmount = Math.max(0, asset.amount - lockedAmount);
                  
                  if (asset.amount === 0) return null;
                  
                  return (
                    <div key={asset.symbol} className="flex justify-between text-xs">
                      <span>{asset.symbol}:</span>
                      <span>
                        Disponível: {formatDecimal(availableAmount)} | 
                        Bloqueado: {formatDecimal(lockedAmount)} | 
                        Total: {formatDecimal(asset.amount)}
                      </span>
                    </div>
                  );
                })}
                
                {/* Show staking positions in asset breakdown */}
                {stakingPositions && stakingPositions.length > 0 && (
                  <>
                    <div className="text-xs font-medium text-blue-400 mt-2">Em Staking:</div>
                    {stakingPositions.map(position => (
                      <div key={position.id} className="flex justify-between text-xs">
                        <span>{position.asset}:</span>
                        <span>
                          Quantidade: {formatDecimal(position.amount)} | 
                          APY: {formatDecimal(position.apy)}%
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

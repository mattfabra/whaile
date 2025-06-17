
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { formatDecimal } from "@/lib/utils";

export const BalanceBreakdown: React.FC = () => {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();

  // Calculate total portfolio value
  let totalValue = 0;
  let availableValue = 0;

  assets.forEach(asset => {
    if (asset.symbol.toUpperCase() === "USDT") {
      totalValue += asset.amount;
      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      availableValue += Math.max(0, asset.amount - lockedAmount);
    } else {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      if (priceData) {
        const assetValue = asset.amount * priceData.price;
        totalValue += assetValue;
        
        const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
        const availableAmount = Math.max(0, asset.amount - lockedAmount);
        availableValue += availableAmount * priceData.price;
      }
    }
  });

  const lockedValue = totalValue - availableValue;
  const availablePercentage = totalValue > 0 ? (availableValue / totalValue) * 100 : 0;
  const lockedPercentage = totalValue > 0 ? (lockedValue / totalValue) * 100 : 0;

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
                <p>Bloqueado: Colateral de empréstimos ativos</p>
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
              <span>Bloqueado: {formatDecimal(lockedPercentage, 1)}%</span>
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-green-500/10 rounded-md">
              <div className="text-sm font-medium text-green-400">💰 Disponível</div>
              <div className="text-lg font-bold">${formatDecimal(availableValue, 2)}</div>
              <div className="text-xs text-muted-foreground">Livre para operações</div>
            </div>
            
            <div className="p-3 bg-orange-500/10 rounded-md">
              <div className="text-sm font-medium text-orange-400">🔒 Bloqueado</div>
              <div className="text-lg font-bold">${formatDecimal(lockedValue, 2)}</div>
              <div className="text-xs text-muted-foreground">Colateral de empréstimos</div>
            </div>
          </div>

          {/* Asset-by-asset breakdown if there are locked assets */}
          {lockedValue > 0 && (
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
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

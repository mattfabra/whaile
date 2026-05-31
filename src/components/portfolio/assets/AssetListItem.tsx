
import React from "react";
import { Asset } from "@/types/wallet";
import { formatBrazilianCurrency } from "../utils/formatters";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useInsurancePortfolio } from "@/hooks/useInsurancePortfolio";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { CryptoBalanceDisplay } from "@/components/common/CryptoBalanceDisplay";
import { MoneyDisplay } from "@/components/common/MoneyDisplay";
import { Shield, Lock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AssetListItemProps {
  asset: Asset;
  currentPrice: number;
  change: number;
  currentValue: number;
  availableBalance: number;
  lockedAmount: number;
}

export const AssetListItem = ({ 
  asset, 
  currentPrice,
  change,
  currentValue,
  availableBalance,
  lockedAmount
}: AssetListItemProps) => {
  const { prices } = useCryptoPrices();
  const { insuredAssets, hasActiveInsurance } = useInsurancePortfolio();
  
  const cryptoInfo = prices.find(p => p.symbol === asset.symbol);
  
  // Check if this asset has insurance coverage (for USDT specifically since that's what we insure)
  const hasInsurance = hasActiveInsurance && asset.symbol.toUpperCase() === 'USDT';
  const totalInsuredAmount = insuredAssets.reduce((sum, insured) => sum + insured.amount, 0);
  
  return (
    <div 
      className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border hover:bg-accent/5 transition-colors"
      data-crypto-symbol={asset.symbol}
      data-crypto-amount={asset.amount}
      data-crypto-value={currentValue}
      data-crypto-price={currentPrice}
    >
      <div className="flex items-center gap-3">
        <CryptoLogo 
          symbol={asset.symbol} 
          image={cryptoInfo?.image} 
          size="sm" 
        />
        <div className="flex flex-col">
          <div className="flex items-center gap-1">
            <span className="font-medium">{asset.name}</span>
            {hasInsurance && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Shield className="h-3 w-3 text-green-500" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">
                      {formatBrazilianCurrency(totalInsuredAmount)} protegidos por seguro ativo
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <div className="text-muted-foreground text-sm">
            <span className="text-foreground">Disponível: </span>
            <CryptoBalanceDisplay 
              value={availableBalance} 
              symbol={asset.symbol}
              maxDecimals={6}
            />
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="font-medium">
          <MoneyDisplay value={currentValue} symbol={asset.symbol} size="md" stack />
        </div>
        {lockedAmount > 0 && (
          <div className="text-xs text-orange-400 flex items-center justify-end gap-1">
            <Lock className="h-3 w-3" />
            <CryptoBalanceDisplay 
              value={lockedAmount} 
              symbol={asset.symbol}
              maxDecimals={4}
            /> bloqueado
          </div>
        )}
        <div className="text-sm flex items-center justify-end gap-1">
          <span className={change >= 0 ? "text-green-500" : "text-red-500"}>
            {change > 0 ? "+" : ""}{change.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
};


import React from "react";
import { Asset } from "@/types/wallet";
import { formatBrazilianCurrency, formatCryptoAmount } from "../utils/formatters";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoLogo } from "@/components/common/CryptoLogo";

interface AssetListItemProps {
  asset: Asset;
  currentPrice: number;
  change: number;
  currentValue: number;
}

export const AssetListItem = ({ 
  asset, 
  currentPrice,
  change,
  currentValue 
}: AssetListItemProps) => {
  const { prices } = useCryptoPrices();
  const cryptoInfo = prices.find(p => p.symbol === asset.symbol);
  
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
          <span className="font-medium">{asset.name}</span>
          <span className="text-sm text-muted-foreground">
            {formatCryptoAmount(asset.amount, asset.symbol)} {asset.symbol}
          </span>
        </div>
      </div>
      <div className="text-right">
        <div className="font-medium">
          {formatBrazilianCurrency(currentValue)}
        </div>
        <div className="text-sm flex items-center justify-end gap-1">
          <span className={change >= 0 ? "text-green-500" : "text-red-500"}>
            {change > 0 ? "+" : ""}{change.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
};

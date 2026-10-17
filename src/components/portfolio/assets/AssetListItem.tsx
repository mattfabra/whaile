
import React from "react";
import { Asset } from "@/types/wallet";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { CryptoBalanceDisplay } from "@/components/common/CryptoBalanceDisplay";
import { MoneyDisplay } from "@/components/common/MoneyDisplay";
import { Lock } from "lucide-react";

interface AssetListItemProps {
  asset: Asset;
  currentPrice: number;
  change?: number;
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

  const cryptoInfo = prices.find(p => p.symbol === asset.symbol);
  
  return (
    <div 
      className="flex min-h-20 min-w-0 items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/20"
      data-crypto-symbol={asset.symbol}
      data-crypto-amount={asset.amount}
      data-crypto-value={currentValue}
      data-crypto-price={currentPrice}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted/70">
          <CryptoLogo symbol={asset.symbol} logoURI={asset.logoURI} mint={asset.address} image={cryptoInfo?.image} size="lg" />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-bold text-foreground" title={asset.name}>{asset.symbol}</span>
          <div className="flex min-w-0 items-center gap-1 truncate text-sm text-muted-foreground">
            <CryptoBalanceDisplay 
              value={availableBalance} 
              symbol={asset.symbol}
              maxDecimals={6}
            />
          </div>
          {lockedAmount > 0 && (
            <span className="flex items-center gap-1 text-xs text-warning">
              <Lock className="h-3 w-3 shrink-0" />
              <CryptoBalanceDisplay value={lockedAmount} symbol={asset.symbol} maxDecimals={4} /> em garantia
            </span>
          )}
        </div>
      </div>
      <div className="min-w-0 shrink-0 text-right tabular-nums">
        {currentPrice > 0 ? <MoneyDisplay value={currentValue} size="md" stack primaryClassName="font-semibold whitespace-nowrap tabular-nums" /> : <span className="text-sm text-muted-foreground">Cotação indisponível</span>}
        {change !== undefined && <div className="mt-0.5 flex items-center justify-end gap-1 text-sm">
          <span className={change >= 0 ? "text-success" : "text-destructive"}>
            {change > 0 ? "+" : ""}{change.toFixed(2)}%
          </span>
        </div>}
      </div>
    </div>
  );
};

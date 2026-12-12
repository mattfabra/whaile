import React from "react";
import { Asset } from "@/types/wallet";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { CryptoBalanceDisplay } from "@/components/common/CryptoBalanceDisplay";
import { MoneyDisplay } from "@/components/common/MoneyDisplay";
import { Lock } from "lucide-react";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { portfolioMarketChange, previousMarketValue } from "@/utils/portfolioMarketChange";
import { displayAssetName } from "@/lib/assetDisplay";

interface AssetListItemProps {
  asset: Asset;
  currentPrice: number;
  change: number | undefined;
  currentValue: number;
  availableBalance: number;
  lockedAmount: number;
  onOpenDetail?: () => void;
}

export const AssetListItem = ({
  asset,
  currentPrice,
  change,
  currentValue,
  availableBalance,
  lockedAmount,
  onOpenDetail,
}: AssetListItemProps) => {
  const { prices } = useCryptoPrices();
  const { rate } = useUsdBrlRate();
  const previous = previousMarketValue(currentValue, change);
  const movement =
    rate && previous !== null ? portfolioMarketChange(currentValue, previous, rate) : null;

  const cryptoInfo = prices.find((p) => p.symbol === asset.symbol);

  return (
    <button
      type="button"
      className="flex min-h-20 min-w-0 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-0"
      data-crypto-symbol={asset.symbol}
      data-crypto-amount={asset.amount}
      data-crypto-value={currentValue}
      data-crypto-price={currentPrice}
      onClick={onOpenDetail}
      aria-label={`Detalhe de ${asset.name || asset.symbol}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <CryptoLogo
          symbol={asset.symbol}
          image={cryptoInfo?.image}
          logoURI={(asset as any).logoURI}
          mint={(asset as any).address}
          size="lg"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-bold text-foreground" title={asset.symbol}>
            {displayAssetName(asset.symbol, asset.name)}
          </span>
          <div className="flex min-w-0 items-center gap-1 truncate text-sm text-muted-foreground">
            <CryptoBalanceDisplay value={availableBalance} symbol={asset.symbol} maxDecimals={6} />
          </div>
          {lockedAmount > 0 && (
            <span className="flex items-center gap-1 text-xs text-warning">
              <Lock className="h-3 w-3 shrink-0" />
              <CryptoBalanceDisplay value={lockedAmount} symbol={asset.symbol} maxDecimals={4} /> em
              garantia
            </span>
          )}
        </div>
      </div>
      <div className="min-w-0 shrink-0 text-right tabular-nums">
        <MoneyDisplay
          value={currentValue}
          symbol={asset.symbol}
          size="md"
          hideSecondary
          primaryClassName="font-semibold"
        />
        <div className="mt-0.5 flex items-center justify-end gap-1 text-sm">
          {movement && (
            <span
              className={movement.amountBrl >= 0 ? "text-success" : "text-destructive"}
              title="Variação estimada de mercado em 24h"
            >
              {movement.amountBrl < 0 ? "-" : "+"}
              {Math.abs(movement.amountBrl).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

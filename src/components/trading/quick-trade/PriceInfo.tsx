import { displayAssetTicker } from "@/lib/assetDisplay";
import { jupiterImpactToPercent } from "@/lib/swap/priceImpactGuard";

import React, { useMemo } from "react";
import { PriceInfoProps } from "../types";
import { formatCurrency, formatFeeBps } from "../utils/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { QuoteResult } from "@/services/solana/jupiterService";
import { useLanguage } from "@/contexts/LanguageContext";

interface ExtendedPriceInfoProps extends PriceInfoProps {
  jupiterQuote?: QuoteResult | null;
}

export const PriceInfo: React.FC<ExtendedPriceInfoProps> = ({ 
  fromCrypto, 
  toCrypto, 
  amount, 
  prices,
  type,
  isLoading = false,
  jupiterQuote = null,
}) => {
  const { t } = useLanguage();
  const calculationResult = useMemo(() => {
    // Only use Jupiter quote data — no manual calculations
    if (jupiterQuote) {
      const rate = jupiterQuote.inputAmount / jupiterQuote.outputAmount;
      return {
        fromValue: jupiterQuote.inputAmount,
        toValue: jupiterQuote.outputAmount,
        rate,
        rateFormatted: `${formatCurrency(rate, 6)} ${displayAssetTicker(fromCrypto)}/${displayAssetTicker(toCrypto)}`,
        fee: jupiterQuote.fee,
        priceImpact: jupiterQuote.priceImpact,
        minimumReceived: jupiterQuote.minimumReceived,
        route: jupiterQuote.route,
        isJupiter: true,
        jupiterFeeBps: jupiterQuote.jupiterFeeBps,
      };
    }

    // No quote available — return zeros (loading skeleton handles UX)
    return {
      fromValue: 0,
      toValue: 0,
      rate: 0,
      rateFormatted: "—",
      fee: 0,
      priceImpact: null as number | null,
      minimumReceived: 0,
      route: [],
      isJupiter: false,
      jupiterFeeBps: undefined as number | undefined,
    };
  }, [fromCrypto, toCrypto, amount, prices, type, jupiterQuote]);

  const impactPct =
    calculationResult.priceImpact == null
      ? null
      : jupiterImpactToPercent(calculationResult.priceImpact);
  
  const getDecimalPrecision = (symbol: string) => {
    return ["USDT", "USDC", "DAI", "BUSD"].includes(symbol.toUpperCase()) ? 2 : 8;
  };
  
  // Show loading when waiting for Jupiter quote (amount entered but no quote yet)
  if (isLoading || (amount > 0 && !jupiterQuote)) {
    return (
      <div className="space-y-2 p-3 rounded-md bg-muted/50">
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-32 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-32 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-40 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-16 h-5" />
          <Skeleton className="w-24 h-5" />
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-2 p-3 rounded-md bg-muted/50">
      <div className="flex items-start justify-between gap-3 text-sm">
        <span className="shrink-0 text-muted-foreground">{t("common.youPay")}:</span>
        <span className="min-w-0 break-words text-right">
          {formatCurrency(calculationResult.fromValue, getDecimalPrecision(fromCrypto))} {displayAssetTicker(fromCrypto)}
        </span>
      </div>
      
      <div className="flex items-start justify-between gap-3 text-sm">
        <span className="shrink-0 text-muted-foreground">{t("common.youReceive")}:</span>
        <span className="min-w-0 break-words text-right">
          {formatCurrency(calculationResult.toValue, getDecimalPrecision(toCrypto))} {displayAssetTicker(toCrypto)}
        </span>
      </div>
      
      <div className="flex items-start justify-between gap-3 text-sm">
        <span className="shrink-0 text-muted-foreground">{t("common.exchangeRate")}:</span>
        <span className="min-w-0 break-words text-right">{calculationResult.rateFormatted}</span>
      </div>
      
      <div className="flex items-start justify-between gap-3 text-sm">
        <span className="shrink-0 text-muted-foreground">{t("common.txFee")}:</span>
        <span className="min-w-0 break-words text-right">
          {calculationResult.fee > 0 
            ? `${formatCurrency(calculationResult.fee, 6)} SOL`
            : `0,00 SOL`
          }
        </span>
      </div>

      {typeof calculationResult.jupiterFeeBps === 'number' && (
        <div className="flex justify-between gap-3 text-sm">
          <span className="shrink-0 text-muted-foreground">{t("swap.jupiterFee")}:</span>
          <span className="text-right">{formatFeeBps(calculationResult.jupiterFeeBps)}</span>
        </div>
      )}

      {calculationResult.isJupiter && impactPct != null && impactPct > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t("common.priceImpact")}:</span>
          <span className={impactPct > 3 ? 'text-destructive' : ''}>
            {impactPct.toFixed(2)}%
          </span>
        </div>
      )}
      {calculationResult.isJupiter && impactPct == null && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t("common.priceImpact")}:</span>
          <span className="text-muted-foreground">—</span>
        </div>
      )}

      {calculationResult.isJupiter && calculationResult.minimumReceived > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t("common.minReceived")}:</span>
          <span>
            {formatCurrency(calculationResult.minimumReceived, getDecimalPrecision(toCrypto))} {displayAssetTicker(toCrypto)}
          </span>
        </div>
      )}

      {calculationResult.isJupiter && calculationResult.route.length > 0 && (
        <div className="flex items-start justify-between gap-3 text-sm">
          <span className="shrink-0 text-muted-foreground">{t("common.via")}:</span>
          <span className="min-w-0 break-words text-right text-xs text-muted-foreground">
            {calculationResult.route.join('')}
          </span>
        </div>
      )}
    </div>
  );
};


import { isLowLiquiditySwapToken } from "@/config/swapTokenCatalog";
import { isUsdcOnlyStock, needsUsdcForStock } from "@/config/xstocks";
import { displayAssetTicker } from "@/lib/assetDisplay";
import { fillMessage } from "@/lib/i18n/messages";
import React from "react";
import { PriceInfo } from "./PriceInfo";
import { SwapSubmitButton } from "./SwapSubmitButton";
import { AssetRiskNotice, getAssetRiskKind, useAssetRiskAck } from "@/components/legal/AssetRiskNotice";
import { CryptoPrice } from "@/services/crypto/types";
import { QuoteResult } from "@/services/solana/jupiterService";
import { assessPriceImpact, marketUsdPrice } from "@/lib/swap/priceImpactGuard";
import { PriceImpactNotice } from "./PriceImpactNotice";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapActionSectionProps {
  parsedAmount: number;
  fromCrypto: string;
  toCrypto: string;
  isSufficientBalance: boolean;
  fromCryptoPrice: number;
  toCryptoPrice: number;
  prices: CryptoPrice[];
  referencePrices: CryptoPrice[];
  onConfirm: () => void;
  isLoading?: boolean;
  canCalculate?: boolean;
  jupiterQuote?: QuoteResult | null;
  quoteError?: string | null;
}

export const SwapActionSection: React.FC<SwapActionSectionProps> = ({
  parsedAmount,
  fromCrypto,
  toCrypto,
  isSufficientBalance,
  fromCryptoPrice,
  toCryptoPrice,
  prices,
  referencePrices,
  onConfirm,
  isLoading = false,
  canCalculate = false,
  jupiterQuote = null,
  quoteError = null,
}) => {
  const { t } = useLanguage();
  const riskKind = getAssetRiskKind(toCrypto, fromCrypto);
  const lowLiquiditySymbol = [toCrypto, fromCrypto].find((s) => isLowLiquiditySwapToken(s))?.toUpperCase();
  const { acked, acknowledge } = useAssetRiskAck(riskKind);
  // Ações e ETFs da Ondo só negociam com USDC, na compra e na venda.
  const usdcOnlyStock = needsUsdcForStock(fromCrypto, toCrypto) ? (isUsdcOnlyStock(toCrypto) ? toCrypto : fromCrypto) : null;
  const impact = jupiterQuote
    ? assessPriceImpact({
        priceImpactFraction: jupiterQuote.priceImpact,
        inputAmount: jupiterQuote.inputAmount,
        outputAmount: jupiterQuote.outputAmount,
        inputPriceUsd: marketUsdPrice(referencePrices, fromCrypto),
        outputPriceUsd: marketUsdPrice(referencePrices, toCrypto),
        requireAssessment: jupiterQuote.priceImpact == null || jupiterQuote.source === "titan",
      })
    : null;
  return (
  <>
    {canCalculate && parsedAmount > 0 && fromCrypto && toCrypto && (
      <PriceInfo
        fromCrypto={fromCrypto}
        toCrypto={toCrypto}
        amount={parsedAmount}
        prices={prices}
        type="SWAP"
        isLoading={isLoading}
        jupiterQuote={jupiterQuote}
      />
    )}
    {usdcOnlyStock && (
      <p role="alert" className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
        {fillMessage(t("swap.usdcOnlyStock"), displayAssetTicker(usdcOnlyStock))}
      </p>
    )}
    {quoteError && canCalculate && !usdcOnlyStock && (
      <p className="text-xs text-destructive text-center">{quoteError}</p>
    )}
    {!jupiterQuote && canCalculate && !isLoading && !quoteError && !usdcOnlyStock && (
      <p className="text-xs text-muted-foreground text-center">{t("common.quoteUnavailable")}</p>
    )}
    {lowLiquiditySymbol && (
      <p role="note" className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
        {fillMessage(t("swap.lowLiquidity"), lowLiquiditySymbol)}
      </p>
    )}
    {impact && !isLoading && <PriceImpactNotice assessment={impact} />}
    {riskKind && !acked && <AssetRiskNotice kind={riskKind} onAcknowledge={acknowledge} />}
    <SwapSubmitButton
      disabled={
        (riskKind !== null && !acked) ||
        impact?.level === "blocked" ||
        !!usdcOnlyStock ||
        !fromCrypto ||
        !toCrypto ||
        parsedAmount <= 0 ||
        !isSufficientBalance ||
        isLoading ||
        !jupiterQuote
      }
      isSufficientBalance={isSufficientBalance}
      fromCrypto={fromCrypto}
      toCrypto={toCrypto}
      onClick={onConfirm}
      isLoading={isLoading}
    />
  </>
  );
};


import React from "react";
import { PriceInfo } from "./PriceInfo";
import { SwapSubmitButton } from "./SwapSubmitButton";
import { CryptoPrice } from "@/services/crypto/types";
import { QuoteResult } from "@/services/solana/jupiterService";

interface SwapActionSectionProps {
  parsedAmount: number;
  fromCrypto: string;
  toCrypto: string;
  isSufficientBalance: boolean;
  fromCryptoPrice: number;
  toCryptoPrice: number;
  prices: CryptoPrice[];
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
  onConfirm,
  isLoading = false,
  canCalculate = false,
  jupiterQuote = null,
  quoteError = null,
}) => (
  <>
    {/* Only show price info when all required data is available */}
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
    {quoteError && canCalculate && (
      <p className="text-xs text-destructive text-center">{quoteError}</p>
    )}
    {!jupiterQuote && canCalculate && !isLoading && !quoteError && (
      <p className="text-xs text-muted-foreground text-center">Não foi possível obter cotação. Tente novamente.</p>
    )}
    <SwapSubmitButton
      disabled={
        !fromCrypto ||
        !toCrypto ||
        parsedAmount <= 0 ||
        !isSufficientBalance ||
        fromCryptoPrice <= 0 ||
        toCryptoPrice <= 0 ||
        isLoading ||
        (!jupiterQuote && canCalculate && !isLoading)
      }
      isSufficientBalance={isSufficientBalance}
      fromCrypto={fromCrypto}
      toCrypto={toCrypto}
      onClick={onConfirm}
      isLoading={isLoading}
    />
  </>
);


import React from "react";
import { PriceInfo } from "./PriceInfo";
import { SwapSubmitButton } from "./SwapSubmitButton";
import { CryptoPrice } from "@/services/crypto/types";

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
  canCalculate?: boolean; // Add this prop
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
  canCalculate = false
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
      />
    )}
    <SwapSubmitButton
      disabled={
        !fromCrypto ||
        !toCrypto ||
        parsedAmount <= 0 ||
        !isSufficientBalance ||
        fromCryptoPrice <= 0 ||
        toCryptoPrice <= 0 ||
        isLoading
      }
      isSufficientBalance={isSufficientBalance}
      fromCrypto={fromCrypto}
      toCrypto={toCrypto}
      onClick={onConfirm}
      isLoading={isLoading}
    />
  </>
);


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
}) => (
  <>
    {parsedAmount > 0 && (
      <PriceInfo
        fromCrypto={fromCrypto}
        toCrypto={toCrypto}
        amount={parsedAmount}
        prices={prices}
        type="SWAP"
      />
    )}
    <SwapSubmitButton
      disabled={
        parsedAmount <= 0 ||
        !isSufficientBalance ||
        fromCryptoPrice <= 0 ||
        toCryptoPrice <= 0
      }
      isSufficientBalance={isSufficientBalance}
      fromCrypto={fromCrypto}
      toCrypto={toCrypto}
      onClick={onConfirm}
    />
  </>
);

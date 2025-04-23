
import React from "react";
import { PriceInfo } from "./PriceInfo";
import { Button } from "@/components/ui/button";
import { CryptoPrice } from "@/services/crypto/types";

interface BuySellActionSectionProps {
  parsedAmount: number;
  isBuying: boolean;
  selectedCrypto: string;
  isSufficientBalance: boolean;
  cryptoPrice: number;
  prices: CryptoPrice[];
  onConfirm: () => void;
}

export const BuySellActionSection: React.FC<BuySellActionSectionProps> = ({
  parsedAmount,
  isBuying,
  selectedCrypto,
  isSufficientBalance,
  cryptoPrice,
  prices,
  onConfirm
}) => (
  <>
    {parsedAmount > 0 && (
      <PriceInfo 
        fromCrypto={isBuying ? "USDT" : selectedCrypto}
        toCrypto={isBuying ? selectedCrypto : "USDT"}
        amount={parsedAmount}
        prices={prices}
        type={isBuying ? "BUY" : "SELL"}
      />
    )}
    <Button
      className="w-full"
      disabled={parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0}
      onClick={onConfirm}
    >
      {!isSufficientBalance 
        ? "Saldo insuficiente"
        : isBuying 
          ? `Comprar ${selectedCrypto}` 
          : `Vender ${selectedCrypto}`}
    </Button>
  </>
);

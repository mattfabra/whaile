
import React from "react";
import { PriceInfo } from "./PriceInfo";
import { Button } from "@/components/ui/button";
import { CryptoPrice } from "@/services/crypto/types";
import { Loader2 } from "lucide-react";

interface BuySellActionSectionProps {
  parsedAmount: number;
  isBuying: boolean;
  selectedCrypto: string;
  isSufficientBalance: boolean;
  cryptoPrice: number;
  prices: CryptoPrice[];
  onConfirm: () => void;
  isLoading?: boolean;
  canCalculate?: boolean;
}

export const BuySellActionSection: React.FC<BuySellActionSectionProps> = ({
  parsedAmount,
  isBuying,
  selectedCrypto,
  isSufficientBalance,
  cryptoPrice,
  prices,
  onConfirm,
  isLoading = false,
  canCalculate = false
}) => (
  <div className="space-y-4">
    {/* Only show price info when all required data is available */}
    {canCalculate && parsedAmount > 0 && selectedCrypto && (
      <PriceInfo 
        fromCrypto={isBuying ? "USDT" : selectedCrypto}
        toCrypto={isBuying ? selectedCrypto : "USDT"}
        amount={parsedAmount}
        prices={prices}
        type={isBuying ? "BUY" : "SELL"}
        isLoading={isLoading}
      />
    )}
    <Button
      className="w-full h-12 md:h-10 text-base md:text-sm font-medium mobile-button"
      disabled={!selectedCrypto || parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0 || isLoading}
      onClick={onConfirm}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Carregando...
        </>
      ) : !selectedCrypto
        ? `Selecione uma criptomoeda`
        : !isSufficientBalance 
          ? "Saldo insuficiente"
          : isBuying 
            ? `Comprar ${selectedCrypto}` 
            : `Vender ${selectedCrypto}`}
    </Button>
  </div>
);

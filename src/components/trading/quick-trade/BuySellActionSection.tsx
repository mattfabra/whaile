
import React from "react";
import { PriceInfo } from "./PriceInfo";
import { Button } from "@/components/ui/button";
import { CryptoPrice } from "@/services/crypto/types";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface BuySellActionSectionProps {
  parsedAmount: number;
  isBuying: boolean;
  selectedCrypto: string;
  isSufficientBalance: boolean;
  cryptoPrice: number;
  prices: CryptoPrice[];
  onConfirm: () => void;
  isLoading?: boolean;
  canCalculate?: boolean; // Add this prop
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
}) => {
  const { t } = useLanguage();
  return (
  <>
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
      className="w-full"
      disabled={!selectedCrypto || parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0 || isLoading}
      onClick={onConfirm}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {t("common.loading")}
        </>
      ) : !selectedCrypto
        ? t("common.selectAssetAction")
        : !isSufficientBalance 
          ? t("common.insufficientBalance")
          : isBuying 
            ? `${t("common.buy")} ${selectedCrypto}` 
            : `${t("common.sell")} ${selectedCrypto}`}
    </Button>
  </>
  );
};

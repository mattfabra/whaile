
import React from "react";
import { BuySellCryptoDropdown } from "./BuySellCryptoDropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "../utils/formatters";
import { useLanguage } from "@/contexts/LanguageContext";

interface BuySellInputsProps {
  isBuying: boolean;
  amount: string;
  setAmount: (v: string) => void;
  onMaxClick: () => void;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  fromBalance: number;
}

export const BuySellInputs: React.FC<BuySellInputsProps> = ({
  isBuying,
  amount,
  setAmount,
  onMaxClick,
  selectedCrypto,
  setSelectedCrypto,
  fromBalance,
}) => {
  const { t } = useLanguage();
  return (
  <div className="space-y-4">
    <div>
      <Label htmlFor="crypto-selector">
        {isBuying ? `${t("common.buy")}:` : `${t("common.sell")}:`}
      </Label>
      <BuySellCryptoDropdown
        selectedCrypto={selectedCrypto}
        setSelectedCrypto={setSelectedCrypto}
        excludeSymbols={["USDT"]}
      />
    </div>
    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor="amount">{t("common.amount")}</Label>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onMaxClick}
          className="h-6 px-2 text-xs"
        >
          {t("common.max")}
        </Button>
      </div>
      <div className="mt-1.5">
        <Input
          id="amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0,00"
          className="text-right"
        />
        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
          <span>
            {t("common.availableBalance")}: {formatCurrency(fromBalance, isBuying ? 2 : 8)} {isBuying ? "USDT" : selectedCrypto}
          </span>
        </div>
      </div>
    </div>
  </div>

  );
};

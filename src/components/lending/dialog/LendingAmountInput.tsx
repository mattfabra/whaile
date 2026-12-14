
import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";

interface LendingAmountInputProps {
  amount: string;
  handleAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  invalidAmount: boolean;
  maxAmount: number;
  token: string;
  handleMaxClick: () => void;
  amountUSD: number;
  formattedAmountUSD: string;
}

export function LendingAmountInput({
  amount,
  handleAmountChange,
  invalidAmount,
  maxAmount,
  token,
  handleMaxClick,
  amountUSD,
  formattedAmountUSD
}: LendingAmountInputProps) {
  const { t, locale } = useLanguage();
  const formatNumber = (value: number): string => {
    return value.toLocaleString(intlLocale(locale), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <Label htmlFor="amount">{t("lending.amountToLend")}</Label>
        <span className="text-xs text-muted-foreground">
          {fillMessage(t("borrow.form.available"), formatNumber(maxAmount), token)}
        </span>
      </div>
      <div className="flex space-x-2">
        <Input
          id="amount"
          value={amount}
          onChange={handleAmountChange}
          placeholder={`0.00 ${token}`}
          className={invalidAmount ? "border-destructive" : ""}
        />
        <Button variant="outline" onClick={handleMaxClick} type="button">
          {t("common.useMax")}
        </Button>
      </div>
      {!invalidAmount && amount && (
        <p className="text-xs text-muted-foreground">
          ≈ {formattedAmountUSD}
        </p>
      )}
      {invalidAmount && (
        <p className="text-xs text-destructive">
          {parseFloat(amount) <= 0
            ? t("borrow.form.amountGtZero")
            : fillMessage(t("lending.insufficientForLend"), token)}
        </p>
      )}
    </div>
  );
}

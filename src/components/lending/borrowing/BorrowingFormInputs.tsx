
import React from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";

interface BorrowingFormInputsProps {
  token: string;
  amount: string;
  invalidAmount: boolean;
  collateralAsset: string;
  collateralAmount: string;
  invalidCollateral: boolean;
  minRequiredCollateral: number;
  maxCollateral: number;
  collateralOptions: Array<{ symbol: string; amount: number }>;
  onAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCollateralAssetChange: (value: string) => void;
  onCollateralChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onMinCollateralClick: () => void;
  onMaxCollateralClick: () => void;
}

export function BorrowingFormInputs({
  token,
  amount,
  invalidAmount,
  collateralAsset,
  collateralAmount,
  invalidCollateral,
  minRequiredCollateral,
  maxCollateral,
  collateralOptions,
  onAmountChange,
  onCollateralAssetChange,
  onCollateralChange,
  onMinCollateralClick,
  onMaxCollateralClick
}: BorrowingFormInputsProps) {
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const fixedLtvPercentage = 45; // FIXED_LTV_RATIO * 100

  return (
    <div className="space-y-4 py-2">
      {/* Loan amount */}
      <div className="space-y-2">
        <Label htmlFor="amount">{t("borrow.form.amountLabel")}</Label>
        <Input
          id="amount"
          value={amount}
          onChange={onAmountChange}
          placeholder={`0.00 ${token}`}
          className={invalidAmount ? "border-destructive" : ""}
        />
        {invalidAmount && (
          <p className="text-xs text-destructive">
            {t("borrow.form.amountGtZero")}
          </p>
        )}
      </div>
      
      {/* Collateral selection */}
      <div className="space-y-2">
        <Label htmlFor="collateral-asset">{t("borrow.form.selectCollateral")}</Label>
        <Select 
          value={collateralAsset} 
          onValueChange={onCollateralAssetChange}
          disabled={collateralOptions.length === 0}
        >
          <SelectTrigger id="collateral-asset">
            <SelectValue placeholder={t("borrow.form.selectAsset")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {collateralOptions.map((asset) => (
                <SelectItem key={asset.symbol} value={asset.symbol}>
                  {asset.symbol} ({asset.amount.toLocaleString(numberLocale)})
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        
        {collateralOptions.length === 0 && (
          <p className="text-xs text-destructive">
            {t("borrow.form.noCollateralAssets")}
          </p>
        )}
        
        {/* Dynamic LTV Warning */}
        {token && parseFloat(amount) > 0 && collateralAsset && (
          <div className="bg-muted/50 p-3 rounded-lg border">
            <div className="space-y-2">
              <div className="text-sm">
                <span className="text-muted-foreground">{t("borrow.form.needBorrowBefore")}</span>
                <span className="font-medium text-primary">{amount} {token}</span>
                <span className="text-muted-foreground">{t("borrow.form.needBorrowMid")}</span>
                <span className="font-medium text-primary">{minRequiredCollateral.toFixed(4)} {collateralAsset}</span>
                <span className="text-muted-foreground">{t("borrow.form.needBorrowAfter")}</span>
              </div>
              {parseFloat(collateralAmount) > 0 && (
                <div className={`text-sm font-medium ${
                  parseFloat(collateralAmount) >= minRequiredCollateral 
                    ? 'text-success' 
                    : 'text-destructive'
                }`}>
                  {parseFloat(collateralAmount) >= minRequiredCollateral 
                    ? t("borrow.form.collateralOk")
                    : t("borrow.form.collateralLow")
                  }
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Collateral amount */}
      {collateralAsset && (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <Label htmlFor="collateral-amount">{t("borrow.form.collateralAmount")}</Label>
            <span className="text-xs text-muted-foreground">
              {fillMessage(
                t("borrow.form.available"),
                maxCollateral.toLocaleString(numberLocale),
                collateralAsset,
              )}
            </span>
          </div>
          <div className="flex space-x-2">
            <Input
              id="collateral-amount"
              value={collateralAmount}
              onChange={onCollateralChange}
              placeholder={`0.00 ${collateralAsset}`}
              className={invalidCollateral ? "border-destructive" : ""}
            />
            <div className="flex space-x-1">
              <Button variant="outline" onClick={onMinCollateralClick} type="button" size="sm">
                Min
              </Button>
              <Button variant="outline" onClick={onMaxCollateralClick} type="button" size="sm">
                Max
              </Button>
            </div>
          </div>
          {invalidCollateral && (
            <p className="text-xs text-destructive">
              {parseFloat(collateralAmount) < minRequiredCollateral
                ? fillMessage(
                    t("borrow.form.minCollateralLtv"),
                    minRequiredCollateral.toFixed(6),
                    collateralAsset,
                    fixedLtvPercentage,
                  )
                : t("borrow.form.insufficientBalance")}
            </p>
          )}
          {!invalidCollateral && parseFloat(collateralAmount) > 0 && (
            <p className="text-xs text-muted-foreground">
              {fillMessage(
                t("borrow.form.minCollateral"),
                minRequiredCollateral.toFixed(6),
                collateralAsset,
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

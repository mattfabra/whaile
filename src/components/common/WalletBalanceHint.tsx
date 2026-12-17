import { displayAssetTicker } from "@/lib/assetDisplay";
import React from "react";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

interface WalletBalanceHintProps {
  symbol: string;
  /** Optional click handler to fill the max amount. */
  onUseMax?: (balance: number) => void;
  className?: string;
}

/**
 * Presentational hint showing how much of a token the user holds on-chain.
 * Read-only: never changes any operation flow.
 */
export const WalletBalanceHint: React.FC<WalletBalanceHintProps> = ({
  symbol,
  onUseMax,
  className,
}) => {
  const { t, locale } = useLanguage();
  const { getAssetBalance } = useOnchainAssets();
  const balance = getAssetBalance(symbol) || 0;

  const formatted = balance.toLocaleString(intlLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });

  return (
    <div className={`flex items-center justify-between text-xs text-muted-foreground ${className || ""}`}>
      <span>
        {t("common.availableInWallet")}{" "}
        <span className="font-medium text-foreground">{formatted} {displayAssetTicker(symbol)}</span>
      </span>
      {onUseMax && (
        <button
          type="button"
          onClick={() => onUseMax(balance)}
          className="text-primary font-medium hover:underline"
        >
          {t("common.useMax")}
        </button>
      )}
    </div>
  );
};

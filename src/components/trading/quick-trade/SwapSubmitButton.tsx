
import { displayAssetTicker } from "@/lib/assetDisplay";
import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapSubmitButtonProps {
  disabled: boolean;
  isSufficientBalance: boolean;
  fromCrypto: string;
  toCrypto: string;
  onClick: () => void;
  isLoading?: boolean;
}

export const SwapSubmitButton: React.FC<SwapSubmitButtonProps> = ({
  disabled,
  isSufficientBalance,
  fromCrypto,
  toCrypto,
  onClick,
  isLoading = false
}) => {
  const { t } = useLanguage();
  return (
  <Button 
    className="w-full"
    disabled={disabled}
    onClick={onClick}
  >
    {isLoading ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        {t("common.loading")}
      </>
    ) : !isSufficientBalance
      ? t("common.insufficientBalance")
      : `${t("common.swapFor")} ${displayAssetTicker(fromCrypto)} ${t("common.for")} ${displayAssetTicker(toCrypto)}`}
  </Button>
  );
};

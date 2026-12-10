
import React from "react";
import { SwapCryptoSelector } from "./SwapCryptoSelector";
import { SwapAmountInput } from "./SwapAmountInput";
import { SwapSwitchButton } from "./SwapSwitchButton";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapInputsProps {
  fromCrypto: string;
  toCrypto: string;
  amount: string;
  onFromCryptoChange: (crypto: string) => void;
  onToCryptoChange: (crypto: string) => void;
  onAmountChange: (val: string) => void;
  onMaxClick: () => void;
  onSwitch: () => void;
  fromCryptoBalance: number;
}

export const SwapInputs: React.FC<SwapInputsProps> = ({
  fromCrypto,
  toCrypto,
  amount,
  onFromCryptoChange,
  onToCryptoChange,
  onAmountChange,
  onMaxClick,
  onSwitch,
  fromCryptoBalance,
}) => {
  const { t } = useLanguage();
  return (
  <div className="space-y-4">
    <SwapCryptoSelector
      label={`${t("common.from")}:`}
      value={fromCrypto}
      onChange={onFromCryptoChange}
      excludeSymbols={[toCrypto]}
    />
    <SwapAmountInput
      amount={amount}
      balance={fromCryptoBalance}
      onAmountChange={onAmountChange}
      onMaxClick={onMaxClick}
      cryptoSymbol={fromCrypto}
    />
    <SwapSwitchButton onClick={onSwitch} />
    <SwapCryptoSelector
      label={`${t("common.to")}:`}
      value={toCrypto}
      onChange={onToCryptoChange}
      excludeSymbols={[fromCrypto]}
    />
  </div>
  );
};

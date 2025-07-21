
import React from "react";
import { SwapCryptoSelector } from "./SwapCryptoSelector";
import { SwapAmountInput } from "./SwapAmountInput";
import { SwapSwitchButton } from "./SwapSwitchButton";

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
}) => (
  <div className="space-y-5 md:space-y-4">
    <div className="dropdown-container">
      <SwapCryptoSelector
        label="De:"
        value={fromCrypto}
        onChange={onFromCryptoChange}
        excludeSymbols={[toCrypto]}
      />
    </div>
    <SwapAmountInput
      amount={amount}
      balance={fromCryptoBalance}
      onAmountChange={onAmountChange}
      onMaxClick={onMaxClick}
      cryptoSymbol={fromCrypto}
    />
    <div className="flex justify-center py-2">
      <SwapSwitchButton onClick={onSwitch} />
    </div>
    <div className="dropdown-container">
      <SwapCryptoSelector
        label="Para:"
        value={toCrypto}
        onChange={onToCryptoChange}
        excludeSymbols={[fromCrypto]}
      />
    </div>
  </div>
);

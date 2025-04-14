
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AmountInputProps {
  amount: string;
  setAmount: (amount: string) => void;
  calculatedValue: string | null;
  maxAmount: number;
  onMaxClick: () => void;
  selectedCrypto: string;
  tradeType: "buy" | "sell" | "swap";
  usdtBalance: number;
  usdtSpendAmount: string;
  setUsdtSpendAmount: (amount: string) => void;
  cryptoPrice: number;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  amount,
  setAmount,
  maxAmount,
  onMaxClick,
  selectedCrypto,
  tradeType,
  usdtBalance,
  usdtSpendAmount,
  setUsdtSpendAmount,
  cryptoPrice,
}) => {
  const [localIsUSDT, setLocalIsUSDT] = useState(true);

  const handleUSDTChange = (value: string) => {
    setUsdtSpendAmount(value);
    if (cryptoPrice > 0) {
      const cryptoAmount = parseFloat(value) / cryptoPrice;
      setAmount(cryptoAmount.toFixed(8));
    }
  };

  const handleCryptoChange = (value: string) => {
    setAmount(value);
    if (cryptoPrice > 0) {
      const usdtAmount = parseFloat(value) * cryptoPrice;
      setUsdtSpendAmount(usdtAmount.toFixed(2));
    }
  };

  return (
    <div className="space-y-4">
      {/* USDT Input */}
      <div className="relative">
        <label className="text-sm text-muted-foreground mb-2 block">
          Amount in USDT
        </label>
        <Input
          type="number"
          value={usdtSpendAmount}
          onChange={(e) => handleUSDTChange(e.target.value)}
          className="pr-16"
          placeholder="0.00"
          min="0"
          step="0.01"
        />
        <span className="absolute right-3 top-[38px] text-sm text-muted-foreground">
          USDT
        </span>
      </div>

      {/* Crypto Input */}
      <div className="relative">
        <label className="text-sm text-muted-foreground mb-2 block">
          {tradeType === "buy" ? "You will receive" : "Amount in"} {selectedCrypto}
        </label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            value={amount}
            onChange={(e) => handleCryptoChange(e.target.value)}
            className="pr-24"
            placeholder="0.00000000"
            min="0"
            step="0.00000001"
          />
          {maxAmount > 0 && (
            <Button
              onClick={onMaxClick}
              variant="outline"
              size="sm"
              className="h-10 px-3"
            >
              MAX
            </Button>
          )}
        </div>
        <span className="absolute right-3 top-[38px] text-sm text-muted-foreground">
          {selectedCrypto}
        </span>
      </div>

      {/* Current Price Display */}
      {selectedCrypto && cryptoPrice > 0 && (
        <div className="text-sm text-muted-foreground mt-2">
          Current price: 1 {selectedCrypto} = ${cryptoPrice.toLocaleString()} USDT
        </div>
      )}
    </div>
  );
};

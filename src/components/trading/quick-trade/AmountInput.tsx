
import React from "react";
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
    <div className="space-y-4 relative z-10">
      {/* USDT Input with MAX button */}
      <div className="relative">
        <label className="text-sm text-muted-foreground mb-2 block">
          Amount in USDT
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Input
              type="number"
              value={usdtSpendAmount}
              onChange={(e) => handleUSDTChange(e.target.value)}
              className="pr-16"
              placeholder="0.00"
              min="0"
              step="0.01"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              USDT
            </span>
          </div>
          {maxAmount > 0 && (
            <Button
              onClick={onMaxClick}
              variant="outline"
              size="sm"
              className="shrink-0"
            >
              MAX
            </Button>
          )}
        </div>
      </div>

      {/* Crypto Input (without MAX button for better UI) */}
      <div className="relative">
        <label className="text-sm text-muted-foreground mb-2 block">
          {tradeType === "buy" ? "You will receive" : "Amount in"} {selectedCrypto}
        </label>
        <div className="relative">
          <Input
            type="number"
            value={amount}
            onChange={(e) => handleCryptoChange(e.target.value)}
            className="pr-16"
            placeholder="0.00000000"
            min="0"
            step="0.00000001"
            readOnly={tradeType === "buy"}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            {selectedCrypto}
          </span>
        </div>
      </div>

      {/* Current Price Display */}
      {selectedCrypto && cryptoPrice > 0 && (
        <div className="text-sm text-muted-foreground">
          Current price: 1 {selectedCrypto} = ${cryptoPrice.toLocaleString()} USDT
        </div>
      )}
    </div>
  );
};

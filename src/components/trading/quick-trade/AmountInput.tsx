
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
  // Fixed handler for USDT input with proper precision
  const handleUSDTChange = (value: string) => {
    const parsedValue = value === '' ? '' : parseFloat(value).toString();
    setUsdtSpendAmount(parsedValue);
    
    if (cryptoPrice > 0 && parsedValue !== '') {
      // Calculate crypto amount with high precision
      const numValue = parseFloat(parsedValue);
      const cryptoAmount = numValue / cryptoPrice;
      
      // Use 8 decimal places for crypto amounts
      setAmount(cryptoAmount.toFixed(8));
      
      console.log("USDT input changed:", {
        usdtAmount: numValue,
        cryptoPrice,
        calculatedCryptoAmount: cryptoAmount,
        formattedAmount: cryptoAmount.toFixed(8)
      });
    } else {
      setAmount('');
    }
  };

  // Fixed handler for crypto input with proper precision
  const handleCryptoChange = (value: string) => {
    const parsedValue = value === '' ? '' : parseFloat(value).toString();
    setAmount(parsedValue);
    
    if (cryptoPrice > 0 && parsedValue !== '') {
      // Calculate USDT amount with proper precision
      const numValue = parseFloat(parsedValue);
      const usdtAmount = numValue * cryptoPrice;
      
      // Use 2 decimal places for USDT
      setUsdtSpendAmount(usdtAmount.toFixed(2));
      
      console.log("Crypto input changed:", {
        cryptoAmount: numValue,
        cryptoPrice,
        calculatedUsdtAmount: usdtAmount,
        formattedAmount: usdtAmount.toFixed(2)
      });
    } else {
      setUsdtSpendAmount('');
    }
  };

  return (
    <div className="space-y-6">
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
          <Button
            onClick={onMaxClick}
            variant="outline"
            size="sm"
            className="shrink-0 h-10 px-3"
            type="button" // Ensure it doesn't submit forms
          >
            MAX
          </Button>
        </div>
        {/* Display USDT balance for reference */}
        <div className="text-xs text-muted-foreground mt-1">
          Balance: {usdtBalance.toFixed(2)} USDT
        </div>
      </div>

      {/* Crypto Input */}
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
        <div className="text-sm text-muted-foreground mt-2">
          Current price: 1 {selectedCrypto} = ${cryptoPrice.toLocaleString()} USDT
        </div>
      )}
    </div>
  );
};

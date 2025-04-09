
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface AmountInputProps {
  amount: string;
  setAmount: (value: string) => void;
  calculatedValue: string | null;
  estimatedTargetAmount?: string | null;
  targetCrypto?: string;
  maxAmount?: number | null;
  onMaxClick?: () => void;
  selectedCrypto?: string;
  tradeType?: "buy" | "sell" | "swap";
  usdtBalance?: number;
  usdtSpendAmount?: string;
  setUsdtSpendAmount?: (value: string) => void;
  cryptoPrice?: number;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  amount,
  setAmount,
  calculatedValue,
  estimatedTargetAmount,
  targetCrypto,
  maxAmount,
  onMaxClick,
  selectedCrypto,
  tradeType,
  usdtBalance = 0,
  usdtSpendAmount = '',
  setUsdtSpendAmount,
  cryptoPrice = 0
}) => {
  // Track if we're currently handling a percentage button click
  const [isHandlingPercentage, setIsHandlingPercentage] = useState(false);
  
  // Calculate crypto amount from USDT value when usdtSpendAmount changes
  useEffect(() => {
    if (tradeType === "buy" && setAmount && cryptoPrice > 0 && usdtSpendAmount && !isNaN(parseFloat(usdtSpendAmount))) {
      // Only update if the USDT spend amount has actually changed
      const spendAmount = parseFloat(usdtSpendAmount);
      const cryptoAmount = (spendAmount / cryptoPrice).toString();
      
      if (!isNaN(parseFloat(cryptoAmount))) {
        setAmount(cryptoAmount);
      }
    }
  }, [usdtSpendAmount, cryptoPrice, setAmount, tradeType]);
  
  // Calculate USDT amount from crypto value, but only when crypto amount changes directly
  useEffect(() => {
    if (tradeType === "buy" && setUsdtSpendAmount && cryptoPrice > 0 && amount && !isNaN(parseFloat(amount)) && !isHandlingPercentage) {
      const numAmount = parseFloat(amount);
      const spendAmount = (numAmount * cryptoPrice).toString();
      
      // Only update if the values don't match to avoid loops
      if (usdtSpendAmount !== spendAmount) {
        setUsdtSpendAmount(spendAmount);
      }
    }
  }, [amount, cryptoPrice, setUsdtSpendAmount, tradeType, usdtSpendAmount, isHandlingPercentage]);

  // Handle percentage selections
  const handlePercentageClick = (percentage: number) => {
    if (setUsdtSpendAmount && usdtBalance) {
      // Set handling flag before updating value
      setIsHandlingPercentage(true);
      
      // Calculate amount
      const amount = (usdtBalance * (percentage / 100)).toString();
      setUsdtSpendAmount(amount);
      
      // Reset the flag after a short delay to allow the effect to complete
      setTimeout(() => {
        setIsHandlingPercentage(false);
      }, 50);
    }
  };

  const handleMaxUsdtClick = () => {
    if (setUsdtSpendAmount && usdtBalance > 0) {
      // Set handling flag before updating value
      setIsHandlingPercentage(true);
      
      // Set full balance
      setUsdtSpendAmount(usdtBalance.toString());
      
      // Reset the flag after a short delay
      setTimeout(() => {
        setIsHandlingPercentage(false);
      }, 50);
    }
  };

  // Functions for handling direct input changes
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and decimals without auto-formatting
    const value = e.target.value;
    
    // Verify if the value is a valid number or empty string
    if (value === '' || (!isNaN(Number(value)) && !value.includes(','))) {
      setAmount(value);
    }
  };

  const handleUsdtSpendChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and decimals without auto-formatting
    const value = e.target.value;
    
    // Verify if the value is a valid number or empty string
    if (value === '' || (!isNaN(Number(value)) && !value.includes(','))) {
      if (setUsdtSpendAmount) {
        setUsdtSpendAmount(value);
      }
    }
  };

  return (
    <div className="space-y-3">
      {/* Input de quantidade de criptomoeda */}
      <div className="flex items-center gap-2">
        <Input 
          type="text" 
          placeholder="Amount" 
          className="flex-1"
          value={amount}
          onChange={handleAmountChange}
        />
        
        {maxAmount !== undefined && maxAmount > 0 && onMaxClick && tradeType !== "buy" && (
          <Button 
            type="button"
            variant="outline" 
            size="sm"
            onClick={onMaxClick} 
            className="whitespace-nowrap h-full"
          >
            Max
          </Button>
        )}
      </div>
      
      {/* Input de valor em USDT para operações de compra */}
      {tradeType === "buy" && setUsdtSpendAmount && (
        <div className="space-y-2 bg-muted/30 p-3 rounded-md">
          <div className="text-sm text-muted-foreground mb-2">
            Quanto deseja gastar de USDT? 
            <span className="ml-1 text-primary">
              (Saldo disponível: {usdtBalance.toLocaleString('en-US', {maximumFractionDigits: 2})} USDT)
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Input 
              type="text" 
              placeholder="Valor em USDT" 
              className="flex-1"
              value={usdtSpendAmount}
              onChange={handleUsdtSpendChange}
            />
            
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={handleMaxUsdtClick} 
              className="whitespace-nowrap h-full"
            >
              Usar tudo
            </Button>
          </div>
          
          <div className="flex gap-2 mt-2">
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={() => handlePercentageClick(25)} 
              className="flex-1"
            >
              25%
            </Button>
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={() => handlePercentageClick(50)} 
              className="flex-1"
            >
              50%
            </Button>
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={() => handlePercentageClick(75)} 
              className="flex-1"
            >
              75%
            </Button>
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={() => handlePercentageClick(100)} 
              className="flex-1"
            >
              100%
            </Button>
          </div>
        </div>
      )}
      
      {/* Exibição de valores estimados */}
      {calculatedValue && (
        <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
          <span>Valor estimado:</span>
          <span className="font-medium text-foreground">{calculatedValue}</span>
        </div>
      )}
      
      {estimatedTargetAmount && targetCrypto && (
        <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
          <span>Quantidade estimada de {targetCrypto}:</span>
          <span className="font-medium text-foreground">{estimatedTargetAmount}</span>
        </div>
      )}
    </div>
  );
};

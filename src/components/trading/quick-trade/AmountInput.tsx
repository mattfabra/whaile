
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useRef } from "react";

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
  
  // Using refs to track previous values and avoid unnecessary updates
  const prevAmountRef = useRef(amount);
  const prevUsdtAmountRef = useRef(usdtSpendAmount);
  
  // Calculate crypto amount from USDT value only when usdtSpendAmount changes explicitly
  useEffect(() => {
    if (tradeType !== "buy" || !setAmount || cryptoPrice <= 0 || !usdtSpendAmount) {
      return;
    }
    
    // Skip this effect if we're already handling a percentage or the value hasn't changed
    if (isHandlingPercentage || usdtSpendAmount === prevUsdtAmountRef.current) {
      return;
    }
    
    // Parse the USDT amount
    const spendAmount = parseFloat(usdtSpendAmount);
    if (isNaN(spendAmount)) return;
    
    // Calculate the equivalent crypto amount
    const cryptoAmount = (spendAmount / cryptoPrice).toString();
    
    if (!isNaN(parseFloat(cryptoAmount)) && cryptoAmount !== amount) {
      setAmount(cryptoAmount);
    }
    
    // Update the ref
    prevUsdtAmountRef.current = usdtSpendAmount;
  }, [usdtSpendAmount, cryptoPrice, setAmount, tradeType, isHandlingPercentage, amount]);
  
  // Calculate USDT amount from crypto value only when crypto amount changes explicitly
  useEffect(() => {
    if (tradeType !== "buy" || !setUsdtSpendAmount || cryptoPrice <= 0 || !amount) {
      return;
    }
    
    // Skip this effect if we're already handling a percentage or the value hasn't changed
    if (isHandlingPercentage || amount === prevAmountRef.current) {
      return;
    }
    
    // Parse the crypto amount
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return;
    
    // Calculate the equivalent USDT amount
    const spendAmount = (numAmount * cryptoPrice).toString();
    
    if (spendAmount !== usdtSpendAmount) {
      setUsdtSpendAmount(spendAmount);
    }
    
    // Update the ref
    prevAmountRef.current = amount;
  }, [amount, cryptoPrice, setUsdtSpendAmount, tradeType, usdtSpendAmount, isHandlingPercentage]);

  // Handle percentage selections
  const handlePercentageClick = (percentage: number) => {
    if (!setUsdtSpendAmount || usdtBalance <= 0) return;
    
    // Set handling flag
    setIsHandlingPercentage(true);
    
    // Calculate and update the USDT amount
    const calculatedAmount = (usdtBalance * (percentage / 100)).toString();
    setUsdtSpendAmount(calculatedAmount);
    
    // Also update the crypto amount directly to avoid flickering
    if (cryptoPrice > 0) {
      const cryptoAmount = (parseFloat(calculatedAmount) / cryptoPrice).toString();
      setAmount(cryptoAmount);
    }
    
    // Reset the flag after a delay to allow effects to complete
    setTimeout(() => {
      setIsHandlingPercentage(false);
      
      // Update the refs to reflect the new state
      prevUsdtAmountRef.current = calculatedAmount;
      if (cryptoPrice > 0) {
        const cryptoAmount = (parseFloat(calculatedAmount) / cryptoPrice).toString();
        prevAmountRef.current = cryptoAmount;
      }
    }, 100);
  };

  const handleMaxUsdtClick = () => {
    if (!setUsdtSpendAmount || usdtBalance <= 0) return;
    
    // Set handling flag
    setIsHandlingPercentage(true);
    
    // Set full balance as USDT amount
    const fullBalance = usdtBalance.toString();
    setUsdtSpendAmount(fullBalance);
    
    // Also update the crypto amount directly to avoid flickering
    if (cryptoPrice > 0) {
      const cryptoAmount = (usdtBalance / cryptoPrice).toString();
      setAmount(cryptoAmount);
    }
    
    // Reset the flag after a delay to allow effects to complete
    setTimeout(() => {
      setIsHandlingPercentage(false);
      
      // Update the refs to reflect the new state
      prevUsdtAmountRef.current = fullBalance;
      if (cryptoPrice > 0) {
        const cryptoAmount = (usdtBalance / cryptoPrice).toString();
        prevAmountRef.current = cryptoAmount;
      }
    }, 100);
  };

  // Functions for handling direct input changes
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAmount(value);
    prevAmountRef.current = value;
  };

  const handleUsdtSpendChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (setUsdtSpendAmount) {
      setUsdtSpendAmount(value);
      prevUsdtAmountRef.current = value;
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

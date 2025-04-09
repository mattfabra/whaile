
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useRef } from "react";
import { Trash2 } from "lucide-react";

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
  const lastUpdateSourceRef = useRef<'amount' | 'usdt' | null>(null);
  
  // Calculate crypto amount from USDT value when usdtSpendAmount changes
  useEffect(() => {
    if (tradeType !== "buy" || !setAmount || cryptoPrice <= 0 || !usdtSpendAmount) {
      return;
    }
    
    // Skip this effect if we're already handling a percentage or if the source of the update was the amount field
    if (isHandlingPercentage || lastUpdateSourceRef.current === 'amount') {
      return;
    }
    
    // Parse the USDT amount
    const spendAmount = parseFloat(usdtSpendAmount);
    if (isNaN(spendAmount)) return;
    
    // Calculate the equivalent crypto amount
    const cryptoAmount = (spendAmount / cryptoPrice).toString();
    
    if (!isNaN(parseFloat(cryptoAmount))) {
      lastUpdateSourceRef.current = 'usdt';
      setAmount(cryptoAmount);
      
      // Reset the source after a short delay
      setTimeout(() => {
        lastUpdateSourceRef.current = null;
      }, 50);
    }
  }, [usdtSpendAmount, cryptoPrice, setAmount, tradeType, isHandlingPercentage]);
  
  // Calculate USDT amount from crypto value when amount changes
  useEffect(() => {
    if (tradeType !== "buy" || !setUsdtSpendAmount || cryptoPrice <= 0 || !amount) {
      return;
    }
    
    // Skip this effect if we're already handling a percentage or if the source of the update was the USDT field
    if (isHandlingPercentage || lastUpdateSourceRef.current === 'usdt') {
      return;
    }
    
    // Parse the crypto amount
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return;
    
    // Calculate the equivalent USDT amount
    const spendAmount = (numAmount * cryptoPrice).toString();
    
    lastUpdateSourceRef.current = 'amount';
    setUsdtSpendAmount(spendAmount);
    
    // Reset the source after a short delay
    setTimeout(() => {
      lastUpdateSourceRef.current = null;
    }, 50);
  }, [amount, cryptoPrice, setUsdtSpendAmount, tradeType, isHandlingPercentage]);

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
    }, 100);
  };

  // Functions for handling direct input changes
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAmount(value);
  };
  
  const handleClearAmount = () => {
    setAmount('');
    if (setUsdtSpendAmount) {
      setUsdtSpendAmount('');
    }
  };

  const handleUsdtSpendChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (setUsdtSpendAmount) {
      const value = e.target.value;
      setUsdtSpendAmount(value);
    }
  };

  return (
    <div className="space-y-3">
      {/* Input de quantidade de criptomoeda com formatação simplificada */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input 
            type="text" 
            placeholder={`Amount in ${selectedCrypto || 'token'}`}
            className="pr-10"
            value={amount}
            onChange={handleAmountChange}
          />
          {amount && (
            <button 
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={handleClearAmount}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
        
        {maxAmount !== undefined && maxAmount > 0 && onMaxClick && (
          <Button 
            type="button"
            variant="outline" 
            size="sm"
            onClick={onMaxClick} 
            className="whitespace-nowrap h-full"
          >
            MAX
          </Button>
        )}
      </div>
      
      {/* Valor estimado abaixo do input principal, sempre visível */}
      {calculatedValue && (
        <div className="text-sm text-muted-foreground bg-muted/20 p-2 rounded-md flex justify-between">
          <span>≈ Valor em USDT:</span>
          <span className="font-medium text-foreground">{calculatedValue}</span>
        </div>
      )}
      
      {/* Input de valor em USDT para operações de compra (apenas quando necessário) */}
      {tradeType === "buy" && setUsdtSpendAmount && (
        <div className="space-y-2 bg-muted/20 p-3 rounded-md">
          <div className="text-sm text-muted-foreground mb-2">
            Quanto deseja gastar de USDT? 
            <span className="ml-1 text-primary">
              (Saldo disponível: {usdtBalance.toLocaleString('en-US', {maximumFractionDigits: 2})} USDT)
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Input 
                type="text" 
                placeholder="Valor em USDT" 
                className="pr-10"
                value={usdtSpendAmount}
                onChange={handleUsdtSpendChange}
              />
              {usdtSpendAmount && (
                <button 
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setUsdtSpendAmount('')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            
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
      
      {/* Quantidade estimada do token alvo (para operações de swap) */}
      {estimatedTargetAmount && targetCrypto && (
        <div className="text-sm bg-muted/20 p-3 rounded-md">
          <div className="text-muted-foreground">Valor estimado a receber:</div>
          <div className="font-medium text-foreground text-lg mt-1">
            {estimatedTargetAmount} {targetCrypto}
          </div>
        </div>
      )}
    </div>
  );
};

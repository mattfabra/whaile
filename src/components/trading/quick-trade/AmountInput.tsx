
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";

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
  // Calculate spend amount when crypto amount changes
  useEffect(() => {
    if (tradeType === "buy" && setUsdtSpendAmount && cryptoPrice && amount) {
      const numAmount = parseFloat(amount);
      if (!isNaN(numAmount)) {
        const spendAmount = (numAmount * cryptoPrice).toFixed(2);
        setUsdtSpendAmount(spendAmount);
      }
    }
  }, [amount, cryptoPrice, setUsdtSpendAmount, tradeType]);

  // Calculate crypto amount when spend amount changes
  useEffect(() => {
    if (tradeType === "buy" && setUsdtSpendAmount && cryptoPrice && usdtSpendAmount) {
      const spendAmount = parseFloat(usdtSpendAmount);
      if (!isNaN(spendAmount) && cryptoPrice > 0) {
        const cryptoAmount = (spendAmount / cryptoPrice).toString();
        setAmount(cryptoAmount);
      }
    }
  }, [usdtSpendAmount, cryptoPrice, setAmount, tradeType, setUsdtSpendAmount]);

  // Handle percentage selections
  const handlePercentageClick = (percentage: number) => {
    if (setUsdtSpendAmount && usdtBalance) {
      const amount = (usdtBalance * (percentage / 100)).toFixed(2);
      setUsdtSpendAmount(amount);
    }
  };

  const handleMaxUsdtClick = () => {
    if (setUsdtSpendAmount && usdtBalance > 0) {
      setUsdtSpendAmount(usdtBalance.toString());
    }
  };

  return (
    <div className="space-y-3">
      {/* Original crypto amount input */}
      <div className="flex items-center gap-2">
        <Input 
          type="number" 
          placeholder="Amount" 
          className="flex-1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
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
      
      {/* USDT spend amount input for buy operations */}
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
              type="number" 
              placeholder="Valor em USDT" 
              className="flex-1"
              value={usdtSpendAmount}
              onChange={(e) => setUsdtSpendAmount(e.target.value)}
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


import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CryptoPrice } from "@/services/crypto/types";
import { useMemo } from "react";
import { TradeDetails } from "./confirm-dialog/TradeDetails";
import { ValidationError } from "./confirm-dialog/ValidationError";

interface TradeConfirmDialogProps {
  showConfirm: boolean;
  setShowConfirm: (show: boolean) => void;
  tradeType: "buy" | "sell" | "swap";
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  prices: CryptoPrice[];
  formatDate: (date: Date) => string;
  isValid: boolean;
  errorMessage: string;
  handleTrade: () => void;
}

export function TradeConfirmDialog({
  showConfirm,
  setShowConfirm,
  tradeType,
  selectedCrypto,
  targetCrypto,
  amount,
  prices,
  formatDate,
  isValid,
  errorMessage,
  handleTrade
}: TradeConfirmDialogProps) {
  const numericAmount = parseFloat(amount);
  const currentDate = new Date();
  
  const sourcePrice = useMemo(() => {
    const price = prices.find(p => p.symbol === selectedCrypto)?.price;
    return price && !isNaN(price) ? price : 0;
  }, [prices, selectedCrypto]);
  
  const targetPrice = useMemo(() => {
    const price = prices.find(p => p.symbol === targetCrypto)?.price;
    return price && !isNaN(price) ? price : 0;
  }, [prices, targetCrypto]);
  
  const totalValue = useMemo(() => {
    return numericAmount && !isNaN(numericAmount) && sourcePrice ? numericAmount * sourcePrice : 0;
  }, [numericAmount, sourcePrice]);
  
  const swapAmount = useMemo(() => {
    if (tradeType === "swap" && targetPrice > 0 && totalValue > 0) {
      const calculatedAmount = totalValue / targetPrice;
      return calculatedAmount.toFixed(6);
    }
    return "0.000000";
  }, [tradeType, totalValue, targetPrice]);

  const buyAmount = useMemo(() => {
    if (tradeType === "buy" && sourcePrice > 0 && numericAmount > 0) {
      const calculatedAmount = numericAmount / sourcePrice;
      return calculatedAmount.toFixed(8);
    }
    return "0.00000000";
  }, [tradeType, sourcePrice, numericAmount]);

  return (
    <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
      <DialogContent className="sm:max-w-[425px] z-40">
        <DialogHeader>
          <DialogTitle>
            {tradeType === "buy"
              ? `Confirmar compra de ${selectedCrypto}`
              : tradeType === "sell"
              ? `Confirmar venda de ${selectedCrypto}`
              : `Confirmar swap de ${selectedCrypto} para ${targetCrypto}`}
          </DialogTitle>
          <DialogDescription>
            Verifique os detalhes da transação abaixo antes de confirmar.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <TradeDetails
            tradeType={tradeType}
            selectedCrypto={selectedCrypto}
            targetCrypto={targetCrypto}
            numericAmount={numericAmount}
            totalValue={totalValue}
            sourcePrice={sourcePrice}
            targetPrice={targetPrice}
            buyAmount={buyAmount}
            swapAmount={swapAmount}
          />
          
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Data e hora:</span>
            <span className="font-medium text-sm">{formatDate(currentDate)}</span>
          </div>
          
          <div className="pt-3 border-t border-border mt-3">
            <div className="text-primary text-xs">
              <p>Para fins de simulação, esta transação será processada imediatamente sem um período de espera.</p>
            </div>
          </div>
          
          <ValidationError isValid={isValid} errorMessage={errorMessage} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setShowConfirm(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleTrade} 
            disabled={!isValid}
            className={!isValid ? "bg-primary-500/50" : ""}
          >
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

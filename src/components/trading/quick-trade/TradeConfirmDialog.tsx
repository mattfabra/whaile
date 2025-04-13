
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { CryptoPrice } from "@/services/crypto/types";
import { useMemo } from "react";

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
  
  // Calculate trade values with improved error handling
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
  
  // Calculate swap amount with improved precision
  const swapAmount = useMemo(() => {
    if (tradeType === "swap" && targetPrice > 0 && totalValue > 0) {
      const calculatedAmount = totalValue / targetPrice;
      return calculatedAmount.toFixed(6);
    }
    return "0.000000";
  }, [tradeType, totalValue, targetPrice]);

  // Calculate buy amount with correct precision
  const buyAmount = useMemo(() => {
    if (tradeType === "buy" && sourcePrice > 0 && numericAmount > 0) {
      // For buying, we're spending USDT to get the crypto
      // USDT amount (numericAmount) / crypto price = amount of crypto
      const calculatedAmount = numericAmount / sourcePrice;
      return calculatedAmount.toFixed(8);
    }
    return "0.00000000";
  }, [tradeType, sourcePrice, numericAmount]);

  return (
    <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
      <DialogContent className="sm:max-w-[425px]">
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
          <div className="space-y-2 text-sm">
            {tradeType === "buy" && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pagamento:</span>
                  <span className="font-medium">
                    {numericAmount.toFixed(2)} USDT
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Você receberá:</span>
                  <span className="font-medium">
                    {buyAmount} {selectedCrypto}
                  </span>
                </div>
              </>
            )}
            
            {tradeType === "sell" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Venda:</span>
                <span className="font-medium">
                  {numericAmount.toFixed(6)} {selectedCrypto}
                </span>
              </div>
            )}
            
            {tradeType === "swap" && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">De:</span>
                  <span className="font-medium">
                    {numericAmount.toFixed(6)} {selectedCrypto}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Para:</span>
                  <span className="font-medium">
                    {swapAmount} {targetCrypto}
                  </span>
                </div>
              </>
            )}
            
            {tradeType === "buy" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Custo Total:</span>
                <span className="font-medium">
                  ${numericAmount.toLocaleString('en-US', {maximumFractionDigits: 2})}
                </span>
              </div>
            )}
            
            {tradeType === "sell" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor a receber:</span>
                <span className="font-medium">
                  ${totalValue.toLocaleString('en-US', {maximumFractionDigits: 2})} USDT
                </span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-muted-foreground">Preço:</span>
              <span className="font-medium">
                ${sourcePrice.toLocaleString('en-US', {maximumFractionDigits: 2})} por {selectedCrypto}
              </span>
            </div>
            
            {tradeType === "swap" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Preço de destino:</span>
                <span className="font-medium">
                  ${targetPrice.toLocaleString('en-US', {maximumFractionDigits: 2})} por {targetCrypto}
                </span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data e hora:</span>
              <span className="font-medium">{formatDate(currentDate)}</span>
            </div>
            
            <div className="pt-3 border-t border-border mt-3">
              <div className="text-primary text-xs">
                <p>Para fins de simulação, esta transação será processada imediatamente sem um período de espera.</p>
              </div>
            </div>
          </div>
          
          {!isValid && (
            <div className="flex items-center p-3 gap-2 text-destructive bg-destructive/10 rounded-md">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <div className="text-sm font-medium">{errorMessage}</div>
            </div>
          )}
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

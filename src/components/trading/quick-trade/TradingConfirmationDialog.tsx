
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { useTradeActions } from "../hooks/useTradeActions";
import { Loader2 } from "lucide-react";
import { formatCurrency } from "../utils/formatters";
import { toast } from "sonner";

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  tradeDetails: TradeDetails;
  onTradeComplete: () => void;
}

export const TradingConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onClose,
  tradeDetails,
  onTradeComplete
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { executeTrade } = useTradeActions();
  
  // Get the correct type text
  const getTypeText = () => {
    switch (tradeDetails.type) {
      case "BUY": return "COMPRA";
      case "SELL": return "VENDA";
      case "SWAP": return "SWAP";
      default: return "";
    }
  };
  
  // Format decimal precision based on currency type
  const getDecimalPrecision = (symbol: string) => {
    return ["USDT", "USDC", "DAI", "BUSD"].includes(symbol.toUpperCase()) ? 2 : 8;
  };
  
  // Handle confirm button click
  const handleConfirm = async () => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const result = await executeTrade(tradeDetails);
      
      if (result.success) {
        toast.success("Operação realizada com sucesso!");
        onTradeComplete();
      } else {
        setError(result.message || "Ocorreu um erro ao processar a transação");
        toast.error(result.message || "Falha na operação");
        setIsProcessing(false);
      }
    } catch (err) {
      console.error("Trade execution error:", err);
      setError("Erro ao executar a transação");
      toast.error("Erro ao executar a transação");
      setIsProcessing(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={(open) => !isProcessing && !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Operação</DialogTitle>
          <DialogDescription>
            {getTypeText()}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 py-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Você está pagando:</span>
            <span className="font-medium">
              {formatCurrency(tradeDetails.fromAmount, getDecimalPrecision(tradeDetails.fromCrypto))} {tradeDetails.fromCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Você irá receber:</span>
            <span className="font-medium">
              {formatCurrency(tradeDetails.toAmount, getDecimalPrecision(tradeDetails.toCrypto))} {tradeDetails.toCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Preço por unidade:</span>
            <span>
              {tradeDetails.type === "SWAP" 
                ? `${formatCurrency(tradeDetails.price, 6)} ${tradeDetails.fromCrypto}/${tradeDetails.toCrypto}`
                : `${formatCurrency(tradeDetails.price, 2)} USDT/${tradeDetails.type === "BUY" ? tradeDetails.toCrypto : tradeDetails.fromCrypto}`
              }
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Saldo disponível:</span>
            <span>
              {formatCurrency(tradeDetails.availableBalance, getDecimalPrecision(tradeDetails.fromCrypto))} {tradeDetails.fromCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Taxa:</span>
            <span>
              {formatCurrency(tradeDetails.fee, getDecimalPrecision(tradeDetails.fromCrypto))} {tradeDetails.fromCrypto}
            </span>
          </div>
          
          <div className="w-full border-t border-border my-2"></div>
        </div>
        
        {error && (
          <div className="text-destructive text-sm mb-2">
            {error}
          </div>
        )}
        
        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              "Confirmar"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

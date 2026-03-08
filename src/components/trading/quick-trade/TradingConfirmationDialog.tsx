
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2, CheckCircle2 } from "lucide-react";
import { useTradeActions } from "../hooks/useTradeActions";
import { useJupiterSwap } from "@/hooks/useJupiterSwap";
import { formatCurrency } from "../utils/formatters";
import { toast } from "sonner";

interface TradingConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  tradeDetails: TradeDetails;
  onTradeComplete: () => void;
}

export const TradingConfirmationDialog: React.FC<TradingConfirmationDialogProps> = ({
  open,
  onClose,
  tradeDetails,
  onTradeComplete,
}) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const { executeTrade } = useTradeActions();
  const { executeSwap: executeJupiterSwap, quote: jupiterQuote, fetchQuote } = useJupiterSwap();

  // Format for display
  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  const formattedToAmount = formatCurrency(tradeDetails.toAmount, 8);
  const formattedPrice = formatCurrency(tradeDetails.price, 6);
  const formattedFee = formatCurrency(tradeDetails.fee || 0, 6);
  
  // Define labels based on trade type
  const getTradeActionLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return "Comprar";
      case "SELL": return "Vender";
      case "SWAP": return "Confirmar troca";
      default: return "Executar";
    }
  };

  const getPaymentLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return "Pagando";
      case "SELL": return "Vendendo";
      case "SWAP": return "Enviando";
      default: return "Enviando";
    }
  };

  const getReceiveLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return "Recebendo";
      case "SELL": return "Recebendo";
      case "SWAP": return "Recebendo";
      default: return "Recebendo";
    }
  };

  // Handle confirm action
  const handleConfirm = async () => {
    setIsExecuting(true);
    
    try {
      console.log("Executing trade with details:", tradeDetails);
      
      if (tradeDetails.type === "SWAP") {
        // Try Jupiter swap first
        console.log(`🪐 [SWAP] Attempting Jupiter swap: ${tradeDetails.fromAmount} ${tradeDetails.fromCrypto} → ${tradeDetails.toAmount} ${tradeDetails.toCrypto}`);
        
        const jupiterResult = await executeJupiterSwap();
        
        if (jupiterResult.success) {
          toast.success("Troca realizada com sucesso! ✓");
          onTradeComplete();
          onClose();
          return;
        }
        
        // If Jupiter fails, fallback to existing trade system
        console.log(`⚠️ [SWAP] Jupiter failed (${jupiterResult.error}), using fallback`);
      }
      
      // Fallback: Use existing trade actions
      const result = await executeTrade(tradeDetails);
      console.log("Trade execution result:", result);
      
      if (result.success) {
        toast.success("Troca realizada com sucesso! ✓");
        onTradeComplete();
        onClose();
      } else {
        toast.error(result.message || "Algo deu errado, tente novamente");
      }
    } catch (error) {
      console.error("Error executing trade:", error);
      toast.error("Algo deu errado, tente novamente");
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center text-xl flex items-center justify-center gap-2">
            <CircleDollarSign className="h-5 w-5" />
            {tradeDetails.type === "SWAP" ? "Confirmar troca" : `Confirmar ${getTradeActionLabel()}`}
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="bg-accent/30 p-4 rounded-md space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{getPaymentLabel()}</span>
              <span className="font-medium">{formattedFromAmount} {tradeDetails.fromCrypto}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{getReceiveLabel()}</span>
              <span className="font-medium">{formattedToAmount} {tradeDetails.toCrypto}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxa de câmbio</span>
              <span className="font-medium">
                1 {tradeDetails.toCrypto} = {formattedPrice} {tradeDetails.fromCrypto}
              </span>
            </div>
            {tradeDetails.fee > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa da transação</span>
                <span className="font-medium">{formattedFee} {tradeDetails.fromCrypto}</span>
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isExecuting}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isExecuting}
            className="flex-1"
          >
            {isExecuting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : getTradeActionLabel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

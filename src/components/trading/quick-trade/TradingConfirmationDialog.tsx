import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2 } from "lucide-react";
import { useTradeActions } from "../hooks/useTradeActions";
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

  // Format for display
  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  const formattedToAmount = formatCurrency(tradeDetails.toAmount, 8);
  const formattedPrice = formatCurrency(tradeDetails.price, 6);
  const formattedFee = formatCurrency(tradeDetails.fee || 0, 4);
  
  // Define labels based on trade type
  const getTradeActionLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return "Comprar";
      case "SELL": return "Vender";
      case "SWAP": return "Trocar";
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
        console.log(`SWAP confirmation - From: ${tradeDetails.fromAmount} ${tradeDetails.fromCrypto} To: ${tradeDetails.toAmount} ${tradeDetails.toCrypto}`);
      }
      
      const result = await executeTrade(tradeDetails);
      console.log("Trade execution result:", result);
      
      if (result.success) {
        toast.success(result.message || "Operação realizada com sucesso");
        
        // Important: Call onTradeComplete to refresh the UI and update all components
        onTradeComplete();
        
        // Close dialog on success
        onClose();
      } else {
        toast.error(result.message || "Falha ao executar a operação");
        // We keep the dialog open on errors so the user can see what went wrong
      }
    } catch (error) {
      console.error("Error executing trade:", error);
      toast.error("Erro ao executar a transação");
    } finally {
      setIsExecuting(false);
    }
  };

  // Handle cancel action - Adicionando manipulador direto para o botão de cancelar
  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  // Render the confirmation dialog
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] mx-4 max-w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-center text-lg md:text-xl flex items-center justify-center gap-2">
            <CircleDollarSign className="h-5 w-5" />
            Confirmar {getTradeActionLabel()}
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="bg-accent/30 p-4 rounded-md space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-muted-foreground text-sm">{getPaymentLabel()}</span>
              <span className="font-medium text-right text-sm">{formattedFromAmount} {tradeDetails.fromCrypto}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-muted-foreground text-sm">{getReceiveLabel()}</span>
              <span className="font-medium text-right text-sm">{formattedToAmount} {tradeDetails.toCrypto}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-muted-foreground text-sm">Taxa de câmbio</span>
              <span className="font-medium text-right text-sm">
                1 {tradeDetails.toCrypto} = {formattedPrice} {tradeDetails.fromCrypto}
              </span>
            </div>
            {tradeDetails.fee > 0 && (
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground text-sm">Taxa</span>
                <span className="font-medium text-right text-sm">{formattedFee} {tradeDetails.fromCrypto}</span>
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isExecuting}
            className="w-full sm:flex-1 h-12 sm:h-10 order-2 sm:order-1"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isExecuting}
            className="w-full sm:flex-1 h-12 sm:h-10 order-1 sm:order-2"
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

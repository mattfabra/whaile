import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails, TradeResult } from "../types";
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
  onTradeComplete
}) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<TradeResult | null>(null);
  const { executeTrade } = useTradeActions();

  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  const formattedToAmount = formatCurrency(tradeDetails.toAmount, 8);
  const formattedPrice = formatCurrency(tradeDetails.price, 6);
  const formattedFee = formatCurrency(tradeDetails.fee || 0, 4);
  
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

  const handleConfirmTrade = async () => {
    try {
      console.log("Executing trade with details:", tradeDetails);
      setIsExecuting(true);
      
      if (tradeDetails.type === "SWAP") {
        console.log(`SWAP CONFIRMATION: ${tradeDetails.fromAmount} ${tradeDetails.fromCrypto} → ${tradeDetails.toAmount} ${tradeDetails.toCrypto}`);
      }

      const tradeResult = await executeTrade(tradeDetails);
      setResult(tradeResult);
      
      if (tradeResult.success) {
        setTimeout(() => {
          console.log("Trade executed successfully, calling onTradeComplete");
          onTradeComplete();
          
          const operationType = tradeDetails.type === "BUY" 
            ? "Compra" 
            : tradeDetails.type === "SELL" 
              ? "Venda" 
              : "Swap";
              
          toast.success(`${operationType} concluído com sucesso`);
        }, 300);
      } else {
        toast.error(tradeResult.message);
      }
    } catch (error) {
      console.error("Trade execution error:", error);
      setResult({
        success: false,
        message: "Ocorreu um erro ao processar sua transação"
      });
      toast.error("Falha na operação. Tente novamente.");
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center text-xl flex items-center justify-center gap-2">
            <CircleDollarSign className="h-5 w-5" />
            Confirmar {getTradeActionLabel()}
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
                <span className="text-muted-foreground">Taxa</span>
                <span className="font-medium">{formattedFee} {tradeDetails.fromCrypto}</span>
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isExecuting}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmTrade}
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

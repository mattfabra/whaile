
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2, Info } from "lucide-react";
import { useJupiterSwap } from "@/hooks/useJupiterSwap";
import { formatCurrency } from "../utils/formatters";
import { toast } from "sonner";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useWallets } from "@privy-io/react-auth";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { calculateSwapFee, sendWhaileFeeSOL, saveFeeToDB } from "@/services/solana/whaileFeeService";
import { signVersionedTransaction } from "@/services/solana/signTransaction";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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
  const { executeSwap: executeJupiterSwap } = useJupiterSwap();
  const { walletAddress } = useUnifiedWallet();
  const { wallets } = useWallets();
  const { rate: usdBrlRate } = useUsdBrlRate();

  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  const formattedToAmount = formatCurrency(tradeDetails.toAmount, 8);
  const formattedPrice = formatCurrency(tradeDetails.price, 6);
  const formattedFee = formatCurrency(tradeDetails.fee || 0, 6);

  // Whaile fee calculation
  const whaileFee = calculateSwapFee(tradeDetails.fromAmount);
  const whaileFeeUsd = whaileFee; // fromAmount is typically in token units
  const whaileFeeDisplay = whaileFee.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  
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
      default: return "Enviando";
    }
  };

  const getReceiveLabel = () => "Recebendo";

  const handleConfirm = async () => {
    setIsExecuting(true);
    
    try {
      // Best-effort fee collection before swap
      if (walletAddress && whaileFee > 0) {
        try {
          const feeResult = await sendWhaileFeeSOL(
            walletAddress,
            whaileFee * 0.001, // Convert a small fraction as SOL fee
            signVersionedTransaction,
            wallets as any[]
          );
          const brlAmount = usdBrlRate ? whaileFeeUsd * usdBrlRate : 0;
          await saveFeeToDB(walletAddress, 'swap', whaileFee, tradeDetails.fromCrypto, brlAmount, feeResult.txHash);
        } catch (e) {
          console.warn('[WhaileFee] Swap fee failed, continuing:', e);
        }
      }

      const result = await executeJupiterSwap();
      
      if (result.success) {
        toast.success("Troca realizada com sucesso! ✓");
        onTradeComplete();
        onClose();
      } else {
        toast.error(result.error || "Algo deu errado, tente novamente");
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
            {/* Whaile Fee */}
            <div className="flex justify-between items-center border-t border-border/50 pt-2 mt-2">
              <span className="text-muted-foreground flex items-center gap-1">
                Taxa Whaile (0,1%)
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </span>
              <span className="text-xs font-medium">
                {whaileFeeDisplay} {tradeDetails.fromCrypto}
                {usdBrlRate && (
                  <span className="text-muted-foreground ml-1">
                    (≈ R$ {(whaileFeeUsd * usdBrlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={isExecuting} className="flex-1">
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={isExecuting} className="flex-1">
            {isExecuting ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processando...</>
            ) : getTradeActionLabel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

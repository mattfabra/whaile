
import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2, Info } from "lucide-react";
import { jupiterService } from "@/services/solana/jupiterService";
import { signVersionedTransaction } from "@/services/solana/signTransaction";
import { formatCurrency } from "../utils/formatters";
import { toast } from "sonner";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useWallets } from "@privy-io/react-auth";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { calculateSwapFee, saveFeeToDB } from "@/services/solana/whaileFeeService";
import { supabase } from "@/integrations/supabase/client";
import { VersionedTransaction } from "@solana/web3.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const EXECUTION_TIMEOUT_MS = 30000;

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
  const [executionStep, setExecutionStep] = useState<string>('');
  const [timeoutReached, setTimeoutReached] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { walletAddress } = useUnifiedWallet();
  const { wallets } = useWallets();
  const { rate: usdBrlRate } = useUsdBrlRate();

  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  const formattedToAmount = formatCurrency(tradeDetails.toAmount, 8);
  const formattedPrice = formatCurrency(tradeDetails.price, 6);
  const formattedFee = formatCurrency(tradeDetails.fee || 0, 6);

  const whaileFee = calculateSwapFee(tradeDetails.fromAmount);
  const whaileFeeUsd = whaileFee;
  const whaileFeeDisplay = whaileFee.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 });

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeoutReached(false);
      setIsExecuting(false);
      setExecutionStep('');
    }
  }, [open]);
  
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

  const handleConfirm = async () => {
    if (!walletAddress) {
      toast.error("Conecte sua carteira primeiro");
      return;
    }

    setIsExecuting(true);
    setTimeoutReached(false);
    setExecutionStep('Obtendo cotação...');

    timeoutRef.current = setTimeout(() => {
      setTimeoutReached(true);
    }, EXECUTION_TIMEOUT_MS);
    
    try {
      // Fresh Jupiter quote
      console.log(`🔄 [TradingDialog] Fetching fresh quote: ${tradeDetails.fromAmount} ${tradeDetails.fromCrypto} → ${tradeDetails.toCrypto}`);
      
      let quote;
      try {
        quote = await jupiterService.getQuote(tradeDetails.fromCrypto, tradeDetails.toCrypto, tradeDetails.fromAmount);
      } catch (quoteErr: any) {
        console.error('[TradingDialog] Quote fetch failed:', quoteErr);
        toast.error(quoteErr.message || "Não foi possível obter cotação. Tente novamente.");
        return;
      }

      if (!quote || !quote.rawQuote) {
        toast.error("Não foi possível obter cotação. Tente novamente.");
        return;
      }

      // Sign and execute
      setExecutionStep('Aguardando assinatura...');

      const signTx = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
        return await signVersionedTransaction(tx, wallets as any[], walletAddress);
      };

      setExecutionStep('Enviando transação...');
      const result = await jupiterService.executeSwap(quote.rawQuote, walletAddress, signTx);
      
      if (result.success) {
        setExecutionStep('Confirmado!');

        // Save transaction to DB + fee record (best-effort, AFTER swap success)
        try {
          const { data: { user: supaUser } } = await supabase.auth.getUser();
          if (supaUser) {
            await supabase.from('transactions').insert({
              user_id: supaUser.id,
              transaction_type: 'swap' as const,
              from_asset: tradeDetails.fromCrypto,
              to_asset: tradeDetails.toCrypto,
              from_amount: tradeDetails.fromAmount,
              to_amount: quote.outputAmount,
              tx_hash: result.txSignature || null,
              status: 'confirmed' as const,
              metadata: { source: 'quick_trade', priceImpact: quote.priceImpact, fee: quote.fee, route: quote.route },
            });
          }
          // Save fee record (non-blocking)
          if (whaileFee > 0) {
            const brlAmount = usdBrlRate ? whaileFeeUsd * usdBrlRate : 0;
            await saveFeeToDB(walletAddress, 'swap', whaileFee, tradeDetails.fromCrypto, brlAmount, result.txSignature);
          }
        } catch (dbErr) {
          console.warn('[TradingDialog] DB save failed:', dbErr);
        }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'quick-trade-swap', fromCrypto: tradeDetails.fromCrypto, toCrypto: tradeDetails.toCrypto }
        }));

        toast.success("Troca realizada com sucesso! ✓");
        onTradeComplete();
        onClose();
      } else {
        toast.error(result.error || "Algo deu errado, tente novamente");
      }
    } catch (error: any) {
      console.error("Error executing trade:", error);
      if (error.message?.includes('cancelada') || error.message?.includes('rejected')) {
        toast.error("Transação cancelada pelo usuário");
      } else if (error.message?.includes('Conflito de carteiras') || error.message?.includes('não autorizou')) {
        toast.error(error.message);
      } else {
        toast.error(error.message || "Algo deu errado, tente novamente");
      }
    } finally {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setIsExecuting(false);
      setTimeoutReached(false);
      setExecutionStep('');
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
          <DialogDescription className="text-center text-sm text-muted-foreground">
            Revise os detalhes antes de confirmar
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="bg-accent/30 p-4 rounded-md space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{getPaymentLabel()}</span>
              <span className="font-medium">{formattedFromAmount} {tradeDetails.fromCrypto}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Recebendo</span>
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

          {/* Execution step indicator */}
          {isExecuting && executionStep && (
            <p className="text-xs text-muted-foreground text-center">{executionStep}</p>
          )}

          {/* Timeout warning */}
          {timeoutReached && isExecuting && (
            <p className="text-xs text-destructive text-center">
              A operação está demorando. Você pode cancelar e tentar novamente.
            </p>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={isExecuting && !timeoutReached} className="flex-1">
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={isExecuting} className="flex-1">
            {isExecuting ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{executionStep || 'Processando...'}</>
            ) : getTradeActionLabel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

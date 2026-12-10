
import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2, Info } from "lucide-react";
import { assertQuoteWithinReviewed, jupiterService } from "@/services/solana/jupiterService";
import { formatCurrency } from "../utils/formatters";
import { toast } from "sonner";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useSolanaSign } from "@/hooks/useSolanaSign";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { calculateSwapFee, saveFeeToDB } from "@/services/solana/whaileFeeService";
import { supabase } from "@/integrations/supabase/client";
import { VersionedTransaction } from "@solana/web3.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTransactionToast } from "@/hooks/useTransactionToast";
import { watchSignature } from "@/utils/solanaConfirm";
import { assessPriceImpact } from "@/lib/swap/priceImpactGuard";
import { PriceImpactNotice } from "./PriceImpactNotice";

const EXECUTION_TIMEOUT_MS = 30000;
const ALLOW_CLOSE_AFTER_MS = 15000;

interface TradingConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  tradeDetails: TradeDetails;
  onTradeComplete: () => void;
}

export const TradingConfirmationDialog: React.FC<TradingConfirmationDialogProps> = ({
  open, onClose, tradeDetails, onTradeComplete,
}) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionStep, setExecutionStep] = useState<string>('');
  const [canForceClose, setCanForceClose] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const forceCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { walletAddress } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const { rate: usdBrlRate } = useUsdBrlRate();
  const txToast = useTransactionToast();

  const isSwapImpactTracked = typeof tradeDetails.priceImpact === "number";
  const impact = isSwapImpactTracked
    ? assessPriceImpact({
        priceImpactFraction: tradeDetails.priceImpact,
        inputAmount: tradeDetails.fromAmount,
        outputAmount: tradeDetails.toAmount,
        inputPriceUsd: tradeDetails.inputPriceUsd,
        outputPriceUsd: tradeDetails.outputPriceUsd,
      })
    : null;
  const impactBlocked = impact?.level === "blocked";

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
      if (forceCloseTimerRef.current) clearTimeout(forceCloseTimerRef.current);
    };
  }, []);
  useEffect(() => {
    if (open) {
      setCanForceClose(false);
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
    // Block double-clicks while a swap is already running
    if (isExecuting) {
      console.log('[TradingDialog] Already executing, ignoring duplicate click');
      return;
    }
    if (!walletAddress) { toast.error("Conecte sua carteira primeiro"); return; }

    setIsExecuting(true);
    setCanForceClose(false);
    setExecutionStep('Obtendo cotação...');
    forceCloseTimerRef.current = setTimeout(() => setCanForceClose(true), ALLOW_CLOSE_AFTER_MS);

    let progressToastId: string | number | null = null;
    let toastResolved = false; // true once we've called confirm() or fail(), prevents finally from dismissing a success/error toast.
    let modalClosed = false;

    try {
      let quote;
      try {
        quote = await jupiterService.getQuote(
          tradeDetails.fromCrypto,
          tradeDetails.toCrypto,
          tradeDetails.fromAmount,
          50,
          {
            curatedOnly: true,
            inputMint: tradeDetails.fromMint,
            outputMint: tradeDetails.toMint,
          },
        );
      } catch (quoteErr: any) {
        toast.error(quoteErr.message || "Não foi possível obter cotação. Tente novamente.");
        return;
      }

      if (!quote || !quote.rawQuote) {
        toast.error("Não foi possível obter cotação. Tente novamente.");
        return;
      }

      if (tradeDetails.fromMint && quote.inputMint !== tradeDetails.fromMint) {
        toast.error("O mint de origem mudou em relação à cotação revisada. Operação cancelada.");
        return;
      }
      if (tradeDetails.toMint && quote.outputMint !== tradeDetails.toMint) {
        toast.error("O mint de destino mudou em relação à cotação revisada. Operação cancelada.");
        return;
      }
      const drift = assertQuoteWithinReviewed(quote.outputAmount, tradeDetails.toAmount);
      if (!drift.ok) {
        toast.error("A cotação mudou demais desde a revisão. Abra o swap de novo para confirmar o novo valor.");
        return;
      }

      const freshImpact = assessPriceImpact({
        priceImpactFraction: quote.priceImpact,
        inputAmount: quote.inputAmount,
        outputAmount: quote.outputAmount,
        inputPriceUsd: tradeDetails.inputPriceUsd,
        outputPriceUsd: tradeDetails.outputPriceUsd,
      });
      if (freshImpact.level === "blocked") {
        toast.error("Swap bloqueado: impacto de preço muito alto. O par está sem liquidez suficiente no momento.");
        return;
      }

      setExecutionStep('Aguardando assinatura no Privy...');
      const signTx = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
        return await signVersionedTx(tx, walletAddress);
      };

      // CRITICAL: As soon as Privy returns the signature and tx is sent to the network,
      // close the Whaile modal and shift confirmation tracking to a background toast.
      const onSignatureSent = (txSig: string) => {
        if (modalClosed) return;
        modalClosed = true;
        console.log(`✍️ [TradingDialog] Signature received (${txSig.slice(0, 8)}…), closing modal & switching to toast.`);
        progressToastId = txToast.start('Enviando à rede Solana');
        // Feedback imediato: já mostra o link do Solscan enquanto a rede confirma.
        txToast.sent(progressToastId, txSig);

        // Confirmação rápida por polling, independente do confirmTransaction lento
        // do executeSwap. O primeiro que confirmar resolve o toast.
        const watchedToastId = progressToastId;
        watchSignature(txSig, ({ confirmed }) => {
          if (!confirmed || toastResolved) return;
          toastResolved = true;
          txToast.confirm(watchedToastId, txSig, 'Troca concluída');
          window.dispatchEvent(new CustomEvent('portfolio-updated', {
            detail: { timestamp: Date.now(), source: 'quick-trade-swap' },
          }));
        });
        // Reset modal state and close immediately
        setIsExecuting(false);
        setExecutionStep('');
        setCanForceClose(false);
        if (forceCloseTimerRef.current) clearTimeout(forceCloseTimerRef.current);
        onClose();
      };

      setExecutionStep('Confirmando transação na rede Solana...');
      const result = await jupiterService.executeSwap(quote.rawQuote, walletAddress, signTx, onSignatureSent);

      if (result.success) {
        // DB writes & portfolio refresh (background after modal already closed)
        try {
          const { data: { user: supaUser } } = await supabase.auth.getUser();
          if (supaUser) {
            await supabase.from('transactions').insert({
              user_id: supaUser.id, transaction_type: 'swap' as const,
              from_asset: tradeDetails.fromCrypto, to_asset: tradeDetails.toCrypto,
              from_amount: tradeDetails.fromAmount, to_amount: quote.outputAmount,
              tx_hash: result.txSignature || null, status: 'confirmed' as const,
              metadata: { source: 'quick_trade', priceImpact: quote.priceImpact, fee: quote.fee, route: quote.route },
            });
          }
          if (whaileFee > 0) {
            const brlAmount = usdBrlRate ? whaileFeeUsd * usdBrlRate : 0;
            await saveFeeToDB(walletAddress, 'swap', whaileFee, tradeDetails.fromCrypto, brlAmount, result.txSignature);
          }
        } catch (dbErr) { console.warn('[TradingDialog] DB save failed:', dbErr); }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'quick-trade-swap', fromCrypto: tradeDetails.fromCrypto, toCrypto: tradeDetails.toCrypto }
        }));

        if (progressToastId !== null) {
          if (!toastResolved) {
            txToast.confirm(progressToastId, result.txSignature, 'Troca concluída');
            toastResolved = true;
          }
        } else {
          // Modal never closed via signature (edge case) — show success directly
          const txLink = result.txSignature ? `https://solscan.io/tx/${result.txSignature}` : '';
          toast.success('Troca realizada com sucesso!', {
            description: txLink ? `Tx: ${result.txSignature?.slice(0, 8)}...` : undefined,
            action: txLink ? { label: 'Ver no Solscan', onClick: () => window.open(txLink, '_blank') } : undefined,
          });
        }
        onTradeComplete();
        if (!modalClosed) onClose();
      } else {
        if (progressToastId !== null && !toastResolved) {
          txToast.fail(progressToastId, result.error || 'Algo deu errado, tente novamente');
          toastResolved = true;
        } else {
          toast.error(result.error || "Algo deu errado, tente novamente");
        }
      }
    } catch (error: any) {
      console.error("Error executing trade:", error);
      const msg = error.message?.includes('cancelada') || error.message?.includes('rejected')
        ? "Transação cancelada pelo usuário"
        : (error.message || "Algo deu errado, tente novamente");
      if (progressToastId !== null && !toastResolved) {
        txToast.fail(progressToastId, msg);
        toastResolved = true;
      } else {
        toast.error(msg);
      }
    } finally {
      // GUARANTEED reset, even on unexpected throw paths
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (forceCloseTimerRef.current) clearTimeout(forceCloseTimerRef.current);
      // Safety net: dismiss the progress toast ONLY if it was started but never
      // resolved as success or error (rare race between onSignatureSent and an
      // early throw). If it was already resolved, leave it visible to the user.
      if (progressToastId !== null && !toastResolved) {
        try { txToast.dismiss(progressToastId); } catch {}
      }
      setIsExecuting(false);
      setCanForceClose(false);
      setExecutionStep('');
    }
  };

  const handleCancel = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); onClose(); };
  const handleForceClose = () => {
    setIsExecuting(false);
    setExecutionStep('');
    setCanForceClose(false);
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
              <span className="font-medium">1 {tradeDetails.toCrypto} = {formattedPrice} {tradeDetails.fromCrypto}</span>
            </div>
            {tradeDetails.fee > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa da transação</span>
                <span className="font-medium">{formattedFee} {tradeDetails.fromCrypto}</span>
              </div>
            )}
            <div className="flex justify-between items-center border-t border-border/50 pt-2 mt-2">
              <span className="text-muted-foreground flex items-center gap-1">
                Taxa Whaile (0,1%)
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger><Info className="h-3 w-3 text-muted-foreground" /></TooltipTrigger>
                    <TooltipContent><p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p></TooltipContent>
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

          {impact && <PriceImpactNotice assessment={impact} />}

          {isExecuting && executionStep && (
            <p className="text-xs text-muted-foreground text-center">{executionStep}</p>
          )}
          {canForceClose && isExecuting && (
            <p className="text-xs text-muted-foreground text-center">
              Está demorando? Você pode fechar, a transação continua em segundo plano.
            </p>
          )}
        </div>

        <DialogFooter>
          {canForceClose && isExecuting ? (
            <Button variant="outline" onClick={handleForceClose} className="flex-1">
              Fechar
            </Button>
          ) : (
            <Button variant="outline" onClick={handleCancel} disabled={isExecuting} className="flex-1">
              Cancelar
            </Button>
          )}
          <Button onClick={handleConfirm} disabled={isExecuting || impactBlocked} className="flex-1">
            {isExecuting ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{executionStep || 'Processando...'}</>
            ) : getTradeActionLabel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

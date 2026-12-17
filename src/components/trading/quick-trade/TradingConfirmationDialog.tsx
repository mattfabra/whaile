
import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { TradeDetails } from "../types";
import { CircleDollarSign, Loader2, Info } from "lucide-react";
import { jupiterService } from "@/services/solana/jupiterService";
import { formatCurrency, formatFeeBps } from "../utils/formatters";
import { SWAP_V2_MAX_REQUOTE_LOSS } from "@/services/solana/jupiterSwapV2";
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
import { useLanguage } from "@/contexts/LanguageContext";
import { ConfirmDistortionWave } from "@/components/ui/confirm-distortion-wave";
import { displayAssetName, displayAssetTicker } from "@/lib/assetDisplay";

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
  const { t } = useLanguage();
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionStep, setExecutionStep] = useState<string>('');
  const [canForceClose, setCanForceClose] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const forceCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { walletAddress, isPrivyConnected } = useUnifiedWallet();
  // The user confirms in this dialog, so the embedded wallet skips Privy's own prompt.
  const { signVersionedTx } = useSolanaSign({ whaileConfirmed: true });
  const { rate: usdBrlRate } = useUsdBrlRate();
  const txToast = useTransactionToast();

  const isSwapImpactTracked =
    typeof tradeDetails.priceImpact === "number" || tradeDetails.priceImpact === null;
  const impact = isSwapImpactTracked
    ? assessPriceImpact({
        priceImpactFraction: tradeDetails.priceImpact,
        inputAmount: tradeDetails.fromAmount,
        outputAmount: tradeDetails.toAmount,
        inputPriceUsd: tradeDetails.inputPriceUsd,
        outputPriceUsd: tradeDetails.outputPriceUsd,
        requireAssessment: tradeDetails.priceImpact == null,
      })
    : null;
  const impactBlocked = impact?.level === "blocked";

  const formattedFromAmount = formatCurrency(tradeDetails.fromAmount, 8);
  // Swap V2: when the price moves before signing, the dialog shows the new amount and waits for another tap.
  const [updatedToAmount, setUpdatedToAmount] = useState<number | null>(null);
  const shownToAmount = updatedToAmount ?? tradeDetails.toAmount;
  const formattedToAmount = formatCurrency(shownToAmount, 8);
  const formattedPrice = formatCurrency(
    updatedToAmount && updatedToAmount > 0 ? tradeDetails.fromAmount / updatedToAmount : tradeDetails.price,
    6,
  );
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
      setUpdatedToAmount(null);
      setWaveActive(false);
    }
  }, [open]);

  const getTradeActionLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return t("common.buy");
      case "SELL": return t("common.sell");
      case "SWAP": return t("common.confirmSwap");
      default: return t("common.confirm");
    }
  };

  const getPaymentLabel = () => {
    switch (tradeDetails.type) {
      case "BUY": return t("common.paying");
      case "SELL": return t("common.sell");
      default: return t("common.send");
    }
  };

  const [waveActive, setWaveActive] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleConfirm = async () => {
    // Block double-clicks while a swap is already running
    if (isExecuting) {
      console.log('[TradingDialog] Already executing, ignoring duplicate click');
      return;
    }
    if (!walletAddress) { toast.error(t("swap.connectWalletFirst")); return; }

    setIsExecuting(true);
    setCanForceClose(false);
    setExecutionStep(t("swap.gettingQuote"));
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
          { userPublicKey: walletAddress || undefined },
        );
      } catch (quoteErr: any) {
        toast.error(quoteErr.message || t("common.quoteUnavailable"));
        return;
      }

      if (!quote || (quote.source !== 'titan' && !quote.rawQuote)) {
        toast.error(t("common.quoteUnavailable"));
        return;
      }

      if (quote.source === 'jupiter-v2' && quote.outputAmount < shownToAmount * (1 - SWAP_V2_MAX_REQUOTE_LOSS)) {
        setUpdatedToAmount(quote.outputAmount);
        toast.info(t("swap.v2.priceChanged"));
        return;
      }

      const freshImpact = assessPriceImpact({
        priceImpactFraction: quote.priceImpact,
        inputAmount: quote.inputAmount,
        outputAmount: quote.outputAmount,
        inputPriceUsd: tradeDetails.inputPriceUsd,
        outputPriceUsd: tradeDetails.outputPriceUsd,
        requireAssessment: quote.priceImpact == null || quote.source === "titan",
      });
      if (freshImpact.level === "blocked") {
        toast.error(t("swap.blockedImpact"));
        return;
      }

      setExecutionStep(isPrivyConnected ? t("confirm.signingTitle") : t("swap.waitingPrivy"));
      const signTx = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
        return await signVersionedTx(tx, walletAddress);
      };

      // CRITICAL: As soon as Privy returns the signature and tx is sent to the network,
      // close the Whaile modal and shift confirmation tracking to a background toast.
      const onSignatureSent = (txSig: string) => {
        if (modalClosed) return;
        modalClosed = true;
        console.log(`✍️ [TradingDialog] Signature received (${txSig.slice(0, 8)}…), closing modal & switching to toast.`);
        progressToastId = txToast.start(t("tx.sendingSolana"));
        // Feedback imediato: já mostra o link do Solscan enquanto a rede confirma.
        txToast.sent(progressToastId, txSig);

        // Confirmação rápida por polling, independente do confirmTransaction lento
        // do executeSwap. O primeiro que confirmar resolve o toast.
        const watchedToastId = progressToastId;
        watchSignature(txSig, ({ confirmed }) => {
          if (!confirmed || toastResolved) return;
          toastResolved = true;
          txToast.confirm(watchedToastId, txSig, t("swap.completed"));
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

      setExecutionStep(t("swap.confirmingOnSolana"));
      const result = await jupiterService.executeSwap(quote, walletAddress, signTx, onSignatureSent);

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
              metadata: {
                source: 'quick_trade',
                aggregator: quote.source || 'jupiter',
                priceImpact: quote.priceImpact,
                fee: quote.fee,
                route: quote.route,
              },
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
            txToast.confirm(progressToastId, result.txSignature, t("swap.completed"));
            toastResolved = true;
          }
        } else {
          // Modal never closed via signature (edge case) — show success directly
          const txLink = result.txSignature ? `https://solscan.io/tx/${result.txSignature}` : '';
          toast.success(t("swap.successToast"), {
            description: txLink ? `Tx: ${result.txSignature?.slice(0, 8)}...` : undefined,
            action: txLink ? { label: t("tx.viewSolscan"), onClick: () => window.open(txLink, '_blank') } : undefined,
          });
        }
        onTradeComplete();
        if (!modalClosed) onClose();
      } else {
        const updated = (result as { updatedOutputAmount?: number }).updatedOutputAmount;
        if (typeof updated === 'number' && updated > 0) setUpdatedToAmount(updated);
        if (progressToastId !== null && !toastResolved) {
          txToast.fail(progressToastId, result.error || t("tx.somethingWrong"));
          toastResolved = true;
        } else {
          toast.error(result.error || t("tx.somethingWrong"));
        }
      }
    } catch (error: any) {
      console.error("Error executing trade:", error);
      const raw = String(error?.message || "");
      const msg = /cancelada|cancelled|rejected/i.test(raw)
        ? t("tx.cancelledByUser")
        : (error.message || t("tx.somethingWrong"));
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
      // Leaves the review visible again after a failed or cancelled attempt.
      setWaveActive(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); onClose(); };
  const handleForceClose = () => {
    setIsExecuting(false);
    setExecutionStep('');
    setCanForceClose(false);
    onClose();
  };

  const fromLabel = displayAssetName(tradeDetails.fromCrypto) || displayAssetTicker(tradeDetails.fromCrypto);
  const toLabel = displayAssetName(tradeDetails.toCrypto) || displayAssetTicker(tradeDetails.toCrypto);

  const startConfirm = () => {
    if (isExecuting || waveActive || impactBlocked) return;
    setWaveActive(true);
    window.setTimeout(() => {
      void handleConfirm();
    }, 340);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <ConfirmDistortionWave
          active={waveActive || isExecuting}
          className="bg-background"
          revealedContent={
            <div className="flex min-h-[10rem] flex-col items-center justify-center gap-2 bg-background p-6 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-foreground" />
              <p className="text-sm font-medium text-foreground">{executionStep || t("common.processing")}</p>
            </div>
          }
          overlay={null}
        >
        <DialogHeader>
          <DialogTitle className="text-center text-xl flex items-center justify-center gap-2">
            <CircleDollarSign className="h-5 w-5" />
            {tradeDetails.type === "SWAP" ? t("common.confirmSwap") : `${t("common.confirm")} ${getTradeActionLabel()}`}
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-muted-foreground">
            {t("swap.reviewDetails")}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="bg-accent/30 p-4 rounded-md space-y-2">
            <div className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-muted-foreground">{getPaymentLabel()}</span>
              <span className="min-w-0 break-words text-right font-medium">{formattedFromAmount} {fromLabel}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-muted-foreground">{updatedToAmount ? t("swap.v2.updatedValue") : t("common.receiving")}</span>
              <span className="min-w-0 break-words text-right font-medium">{formattedToAmount} {toLabel}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-muted-foreground">{t("common.exchangeRate")}</span>
              <span className="min-w-0 break-words text-right font-medium">1 {toLabel} = {formattedPrice} {fromLabel}</span>
            </div>
            {tradeDetails.fee > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-muted-foreground">{t("common.txFee")}</span>
                <span className="min-w-0 break-words text-right font-medium">{formattedFee} {tradeDetails.fromCrypto}</span>
              </div>
            )}
            {typeof tradeDetails.jupiterFeeBps === 'number' && (
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-muted-foreground">{t("swap.jupiterFee")}</span>
                <span className="min-w-0 break-words text-right font-medium">{formatFeeBps(tradeDetails.jupiterFeeBps)}</span>
              </div>
            )}
            {/* Taxa Whaile só quando a taxa estiver ativa (hoje SWAP_FEE_RATE = 0). */}
            {whaileFee > 0 && (
              <div className="flex justify-between items-center border-t border-border/50 pt-2 mt-2 gap-3 min-w-0">
                <span className="text-muted-foreground flex items-center gap-1 shrink-0">
                  {t("swap.whaileFee")}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger><Info className="h-3 w-3 text-muted-foreground" /></TooltipTrigger>
                      <TooltipContent><p className="text-xs max-w-[200px]">{t("swap.feeTooltip")}</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
                <span className="text-xs font-medium min-w-0 break-words text-right">
                  {whaileFeeDisplay} {tradeDetails.fromCrypto}
                  {usdBrlRate && (
                    <span className="text-muted-foreground ml-1">
                      (≈ R$ {(whaileFeeUsd * usdBrlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>

          {impact && <PriceImpactNotice assessment={impact} />}

          {isExecuting && executionStep && (
            <p className="text-xs text-muted-foreground text-center">{executionStep}</p>
          )}
          {canForceClose && isExecuting && (
            <p className="text-xs text-muted-foreground text-center">
              {t("swap.takingLong")}
            </p>
          )}
        </div>
        </ConfirmDistortionWave>
        <DialogFooter className="static mx-0 mb-0 mt-2 shrink-0 flex-col-reverse gap-2 bg-background p-0 backdrop-blur-none sm:flex-row">
          {canForceClose && isExecuting ? (
            <Button variant="outline" onClick={handleForceClose} className="w-full sm:flex-1">
              {t("common.close")}
            </Button>
          ) : (
            <Button variant="outline" onClick={handleCancel} disabled={isExecuting || waveActive} className="w-full sm:flex-1">
              {t("common.cancel")}
            </Button>
          )}
          <Button
            ref={confirmBtnRef}
            onClick={startConfirm}
            disabled={isExecuting || waveActive || impactBlocked}
            className="w-full sm:flex-1"
          >
            {isExecuting || waveActive ? (
              <><Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" /><span className="min-w-0 break-words">{executionStep || t("common.processing")}</span></>
            ) : getTradeActionLabel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

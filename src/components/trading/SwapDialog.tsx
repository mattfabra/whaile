import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/responsive-dialog";
import { SwapPanel } from "@/components/trading/quick-trade/SwapPanel";
import { TradingConfirmationDialog } from "@/components/trading/quick-trade/TradingConfirmationDialog";
import { TradeDetails } from "@/components/trading/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedToken?: string;
}

export const SwapDialog: React.FC<SwapDialogProps> = ({
  open,
  onOpenChange,
  preselectedToken
}) => {
  const { t } = useLanguage();
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);
  const [tradeKey, setTradeKey] = useState(0);
  const [contentReady, setContentReady] = useState(false);
  useEffect(() => {
    if (!open) { setContentReady(false); return; }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Vaul's entrance lasts 500ms. Keep valuation hooks out of that interval.
    const timer = window.setTimeout(() => setContentReady(true), reduced ? 0 : 550);
    return () => window.clearTimeout(timer);
  }, [open]);

  const handleSwapConfirm = (details: TradeDetails) => {
    // Bump key BEFORE setting details so the confirmation dialog remounts cleanly
    // between sequential trades — prevents stale refs/timers/toast ids from leaking.
    setTradeKey(k => k + 1);
    setTradeDetails(details);
    setShowConfirmation(true);
  };

  const handleTradeComplete = () => {
    setShowConfirmation(false);
    setTradeDetails(null);
    onOpenChange(false);
  };

  const handleConfirmationClose = () => {
    setShowConfirmation(false);
    setTradeDetails(null);
  };

  return (
    // modal={false}: Vaul's modal layer marks the rest of document.body as inert /
    // pointer-events:none. TokenPicker portals to body, so with modal=true the
    // search field and list look visible but cannot focus, type, or scroll.
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent 
        className="h-[min(90dvh,760px)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-[500px]"
        onPointerDownOutside={(e) => {
          // Portaled token picker / dropdowns live outside Vaul content — don't dismiss Swap.
          const target = e.target as Element;
          if (
            target.closest("[data-token-picker]") ||
            target.closest("[data-radix-popper-content-wrapper]") ||
            target.closest('[role="listbox"]')
          ) {
            e.preventDefault();
          }
        }}
        onInteractOutside={(e) => {
          const target = e.target as Element;
          if (
            target.closest("[data-token-picker]") ||
            target.closest("[data-radix-popper-content-wrapper]") ||
            target.closest('[role="listbox"]')
          ) {
            e.preventDefault();
          }
        }}
        onFocusOutside={(e) => {
          const target = e.target as Element;
          if (target.closest("[data-token-picker]")) e.preventDefault();
        }}
      >
        <div data-swap-dialog-portal className="contents">
        <DialogHeader>
          <DialogTitle>{t("swap.title")}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
        {contentReady ? <SwapPanel onConfirm={handleSwapConfirm} initialToCrypto={preselectedToken} /> : (
          <div className="space-y-4" aria-label={t("swap.loading")} aria-busy="true">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        </div>
        </div>
      </DialogContent>

      {/* Trading Confirmation Dialog */}
      {showConfirmation && tradeDetails && (
        <TradingConfirmationDialog
          key={`trade-${tradeKey}`}
          open={showConfirmation}
          onClose={handleConfirmationClose}
          tradeDetails={tradeDetails}
          onTradeComplete={handleTradeComplete}
        />
      )}
    </Dialog>
  );
};
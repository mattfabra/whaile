import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/responsive-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SwapPanel } from "@/components/trading/quick-trade/SwapPanel";
import { StocksPanel } from "@/components/trading/quick-trade/StocksPanel";
import { TradingConfirmationDialog } from "@/components/trading/quick-trade/TradingConfirmationDialog";
import { TradeDetails } from "@/components/trading/types";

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
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);
  const [tradeKey, setTradeKey] = useState(0);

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-[500px]"
        onPointerDownOutside={(e) => {
          // Prevent closing when clicking on dropdown elements
          const target = e.target as Element;
          if (target.closest('[data-radix-popper-content-wrapper]') || target.closest('[role="listbox"]')) {
            e.preventDefault();
          }
        }}
        onInteractOutside={(e) => {
          // Prevent closing when interacting with dropdown elements
          const target = e.target as Element;
          if (target.closest('[data-radix-popper-content-wrapper]') || target.closest('[role="listbox"]')) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Comprar Tokens</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="cripto" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="cripto">Cripto</TabsTrigger>
            <TabsTrigger value="acoes">Ações</TabsTrigger>
          </TabsList>
          <TabsContent value="cripto" className="mt-0">
            <SwapPanel onConfirm={handleSwapConfirm} initialFromCrypto={preselectedToken} />
          </TabsContent>
          <TabsContent value="acoes" className="mt-0">
            <StocksPanel onConfirm={handleSwapConfirm} />
          </TabsContent>
        </Tabs>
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
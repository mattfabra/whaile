import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SwapPanel } from "@/components/trading/quick-trade/SwapPanel";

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
  const handleConfirm = () => {
    // Close dialog after swap is confirmed
    onOpenChange(false);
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
          <DialogTitle>Trocar Criptomoedas</DialogTitle>
        </DialogHeader>
        <SwapPanel onConfirm={handleConfirm} initialFromCrypto={preselectedToken} />
      </DialogContent>
    </Dialog>
  );
};
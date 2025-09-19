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
    // This will be handled by the SwapPanel's internal logic
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Trocar Criptomoedas</DialogTitle>
        </DialogHeader>
        <SwapPanel onConfirm={handleConfirm} initialFromCrypto={preselectedToken} />
      </DialogContent>
    </Dialog>
  );
};

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, X, AlertTriangle } from "lucide-react";

interface ActionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionType: string;
  params: Record<string, string>;
  onConfirm: () => void;
}

export const ActionConfirmDialog: React.FC<ActionConfirmDialogProps> = ({
  open,
  onOpenChange,
  actionType,
  params,
  onConfirm,
}) => {
  const getActionDescription = () => {
    switch (actionType) {
      case "BUY":
        return `Buy ${params.amount} ${params.symbol} with ${params.usingAmount} ${params.usingSymbol}`;
      case "SELL":
        return `Sell ${params.amount} ${params.symbol}`;
      case "STAKE":
        return `Stake ${params.amount} ${params.symbol}`;
      case "LEND":
        return `Lend ${params.amount} ${params.symbol}`;
      case "BORROW":
        return `Borrow ${params.amount} ${params.symbol} using ${params.collateralAmount} ${params.collateralSymbol} as collateral`;
      case "WITHDRAW_STAKE":
        return `Withdraw ${params.amount} from your ${params.symbol} staking position`;
      case "WITHDRAW_LENDING":
        return `Withdraw ${params.amount} from your ${params.symbol} lending position`;
      case "REPAY_BORROWING":
        return `Repay ${params.amount} ${params.symbol} from your borrowing`;
      default:
        return "Unknown action";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Confirm {actionType.replace("_", " ").toLowerCase()} action
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to {getActionDescription()}?
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-2 rounded-md border p-4">
            {Object.entries(params).map(([key, value]) => (
              <React.Fragment key={key}>
                <div className="text-sm font-medium text-muted-foreground capitalize">{key}:</div>
                <div className="text-sm">{value}</div>
              </React.Fragment>
            ))}
          </div>
        </div>
        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            className="gap-1"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" /> Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            className="gap-1"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            <Check className="h-4 w-4" /> Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};


import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";
import { formatStakingNumber, calculateStakingRewards } from "@/services/crypto/stakingYieldService";

interface WithdrawStakingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedPosition: StakingPosition | null;
  onCancel: () => void;
}

export const WithdrawStakingDialog: React.FC<WithdrawStakingDialogProps> = ({
  open,
  onOpenChange,
  selectedPosition,
  onCancel,
}) => {
  const { withdrawStaking } = useWallet();
  const [withdrawPercentage, setWithdrawPercentage] = useState(100);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate rewards in real-time
  const calculatedRewards = selectedPosition 
    ? calculateStakingRewards(selectedPosition) 
    : 0;

  // Calculate the amount to withdraw based on percentage
  const withdrawAmount = selectedPosition 
    ? (selectedPosition.amount * withdrawPercentage) / 100 
    : 0;

  const handleWithdraw = async () => {
    if (!selectedPosition) return;
    
    try {
      setIsSubmitting(true);
      
      // Dispatch withdraw event before actual withdrawal to close dialog
      const withdrawEvent = new CustomEvent('staking-position-withdrawn', {
        detail: { id: selectedPosition.id }
      });
      window.dispatchEvent(withdrawEvent);
      
      // Perform the withdrawal
      await withdrawStaking(selectedPosition.id, withdrawAmount);
      
      // Close dialog
      onOpenChange(false);
    } catch (error) {
      console.error("Error withdrawing stake:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedPosition) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw Staking</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="p-4 bg-muted rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm">Available to Withdraw</span>
              <span className="font-semibold">
                {formatStakingNumber(selectedPosition.amount, 6)} {selectedPosition.asset}
              </span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm">Accrued Rewards</span>
              <span className="font-semibold text-success">
                {formatStakingNumber(calculatedRewards, 6)} {selectedPosition.asset}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">APY</span>
              <span className="font-semibold text-success">{formatStakingNumber(selectedPosition.apy, 2)}%</span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Withdrawal Amount</h3>
              
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">{withdrawPercentage}%</span>
                <span className="text-sm font-semibold">
                  {formatStakingNumber(withdrawAmount, 6)} {selectedPosition.asset}
                </span>
              </div>
              
              <Slider
                value={[withdrawPercentage]}
                onValueChange={(values) => setWithdrawPercentage(values[0])}
                min={1}
                max={100}
                step={1}
                className="my-4"
              />
              
              <div className="flex justify-between">
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setWithdrawPercentage(25)}
                >
                  25%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setWithdrawPercentage(50)}
                >
                  50%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setWithdrawPercentage(75)}
                >
                  75%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setWithdrawPercentage(100)}
                >
                  Max
                </Button>
              </div>
            </div>

            <div className="bg-muted p-3 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">You'll Receive</span>
                <span className="font-semibold">
                  {formatStakingNumber(withdrawAmount + (withdrawPercentage === 100 ? calculatedRewards : 0), 6)} {selectedPosition.asset}
                </span>
              </div>
              
              <div className="text-xs text-muted-foreground">
                {withdrawPercentage < 100 
                  ? "Note: Full rewards can only be claimed with a complete withdrawal (100%)"
                  : "Includes principal and all accrued rewards"}
              </div>
            </div>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button 
                className="w-full" 
                onClick={handleWithdraw}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Processing..." : "Confirm Withdrawal"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

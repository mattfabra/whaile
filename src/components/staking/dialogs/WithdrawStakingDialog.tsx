
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";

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
  onCancel
}) => {
  const { withdrawStaking } = useWallet();
  const { toast } = useToast();

  const handleWithdrawStaking = () => {
    if (!selectedPosition) return;
    
    try {
      withdrawStaking(selectedPosition.id, selectedPosition.amount);
      
      // Trigger event to update UI
      const event = new CustomEvent('staking-position-withdrawn', {
        detail: { 
          id: selectedPosition.id,
          timestamp: Date.now() 
        }
      });
      window.dispatchEvent(event);
      
      toast({
        title: "Success",
        description: `Successfully withdrawn ${selectedPosition.amount} ${selectedPosition.asset} from staking`,
      });
      
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to withdraw. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw Staking Position</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-4">
            {selectedPosition && (
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-medium">{selectedPosition.asset} Staking</h3>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Staked Amount:</span>
                    <span className="font-medium">{selectedPosition.amount} {selectedPosition.asset}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Earned Rewards:</span>
                    <span className="font-medium">{selectedPosition.rewards.toFixed(6)} {selectedPosition.asset}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">APY:</span>
                    <span className="font-medium">{selectedPosition.apy}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Start Date:</span>
                    <span className="font-medium">{new Date(selectedPosition.startDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            )}
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">
                You are about to withdraw your entire staked amount and claim all accumulated rewards.
              </p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button onClick={handleWithdrawStaking}>
            Confirm Withdrawal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

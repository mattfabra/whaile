
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";

interface StakingPositionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWithdraw: (position: StakingPosition) => void;
  onStake: () => void;
}

export const StakingPositionsDialog: React.FC<StakingPositionsDialogProps> = ({
  open,
  onOpenChange,
  onWithdraw,
  onStake
}) => {
  const { stakingPositions } = useWallet();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>My Staking Positions</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-4">
            {stakingPositions && stakingPositions.length > 0 ? (
              stakingPositions.map((position, i) => (
                <div key={i} className="p-4 bg-muted rounded-lg">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">{position.asset} Staking</h3>
                    <span className="text-success">{position.apy}% APY</span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                    <span>Staked: {position.amount} {position.asset}</span>
                    <span>Rewards: {position.rewards.toFixed(6)} {position.asset}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="w-full"
                      onClick={() => onWithdraw(position)}
                    >
                      Withdraw & Claim
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center p-4">
                <p className="text-muted-foreground">You don't have any active staking positions.</p>
                <Button 
                  variant="outline"
                  className="mt-2"
                  onClick={onStake}
                >
                  Start Staking
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

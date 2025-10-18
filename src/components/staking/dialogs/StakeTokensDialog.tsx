
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StakeAmountInput } from "./components/StakeAmountInput";
import { StakeLockPeriodSlider } from "./components/StakeLockPeriodSlider";
import { StakeProjectedEarnings } from "./components/StakeProjectedEarnings";
import { useStakeDialogLogic } from "./hooks/useStakeDialogLogic";

interface StakeTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAsset: string;
  setSelectedAsset: React.Dispatch<React.SetStateAction<string>>;
  initialAmount?: number;
  initialLockPeriod?: number;
}

export const StakeTokensDialog: React.FC<StakeTokensDialogProps> = ({
  open,
  onOpenChange,
  selectedAsset,
  setSelectedAsset,
  initialAmount,
  initialLockPeriod
}) => {
  const {
    amount,
    setAmount,
    isSubmitting,
    percentage,
    setPercentage,
    lockPeriod,
    setLockPeriod,
    dynamicApy,
    maxAmount,
    effectiveAmount,
    projectedEarnings,
    handleStake,
    calculateUsdValue
  } = useStakeDialogLogic({ 
    selectedAsset, 
    open,
    initialAmount,
    initialLockPeriod
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stake {selectedAsset}</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-5">
          <StakeAmountInput
            selectedAsset={selectedAsset}
            amount={amount}
            setAmount={setAmount}
            maxAmount={maxAmount}
            percentage={percentage}
            setPercentage={setPercentage}
            effectiveAmount={effectiveAmount}
            calculateUsdValue={calculateUsdValue}
          />
          
          <div className="space-y-4">
            <StakeLockPeriodSlider
              lockPeriod={lockPeriod}
              setLockPeriod={setLockPeriod}
            />
            
            <StakeProjectedEarnings
              dynamicApy={dynamicApy}
              lockPeriod={lockPeriod}
              projectedEarnings={projectedEarnings}
              selectedAsset={selectedAsset}
              effectiveAmount={effectiveAmount}
            />
          </div>
          
          <Button
            onClick={() => handleStake(() => onOpenChange(false))}
            className="w-full"
            disabled={isSubmitting || effectiveAmount <= 0 || !selectedAsset || effectiveAmount > maxAmount}
          >
            {isSubmitting ? "Processando..." : `Stake ${selectedAsset}`}
          </Button>
          
          {effectiveAmount > maxAmount && (
            <div className="text-center text-destructive text-sm">
              Saldo de {selectedAsset} insuficiente
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

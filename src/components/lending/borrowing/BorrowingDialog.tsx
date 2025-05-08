
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { BorrowingFormSection } from "./BorrowingFormSection";
import { CollateralFormSection } from "./CollateralFormSection";
import { BorrowingSummary } from "./BorrowingSummary";
import { ArrowRight } from "lucide-react";

interface BorrowingDialogProps {
  open: boolean;
  onClose: () => void;
  asset: string;
}

export function BorrowingDialog({ open, onClose, asset }: BorrowingDialogProps) {
  const { createBorrowingPosition } = useWallet();
  const [amount, setAmount] = useState<string>("");
  const [collateralAsset, setCollateralAsset] = useState<string>("");
  const [collateralAmount, setCollateralAmount] = useState<string>("");
  const [simulatedInterest, setSimulatedInterest] = useState<number>(0);
  
  const handleConfirmBorrowing = () => {
    const amountValue = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    if (isNaN(amountValue) || amountValue <= 0 || 
        isNaN(collateralAmountValue) || collateralAmountValue <= 0) return;
    
    try {
      createBorrowingPosition(asset, amountValue, getEstimatedApr(asset), collateralAsset, collateralAmountValue);
      onClose();
    } catch (error) {
      console.error("Error creating borrowing position:", error);
    }
  };
  
  // Check if the selected collateral is enough
  const isCollateralEnough = (): boolean => {
    if (!amount || !collateralAsset || !collateralAmount) return false;
    
    const borrowAmount = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    const assets = useWallet().assets;
    const selectedCollateral = assets.find(a => a.symbol === collateralAsset);
    if (!selectedCollateral || collateralAmountValue > selectedCollateral.amount) return false;
    
    const ltv = getCurrentLTV();
    const maxLtv = getAssetRiskFactor(collateralAsset) * 100;
    
    return ltv <= maxLtv;
  };
  
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            Tomar {asset} Emprestado
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <BorrowingFormSection 
            asset={asset}
            amount={amount}
            onAmountChange={(value) => setAmount(value)}
          />
          
          <CollateralFormSection
            borrowAsset={asset}
            borrowAmount={amount}
            collateralAsset={collateralAsset}
            collateralAmount={collateralAmount}
            onCollateralAssetChange={setCollateralAsset}
            onCollateralAmountChange={setCollateralAmount}
          />
          
          {collateralAsset && collateralAmount && (
            <BorrowingSummary 
              asset={asset}
              amount={amount}
              collateralAsset={collateralAsset}
              collateralAmount={collateralAmount}
              simulatedInterest={simulatedInterest}
            />
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleConfirmBorrowing}
            disabled={!isCollateralEnough()}
            className="gap-1"
          >
            Confirmar Empréstimo
            <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Helper imports and functions from the old file
import { getEstimatedApr, getAssetRiskFactor } from "@/services/crypto";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

// Function to calculate current LTV
const getCurrentLTV = (): number => {
  return 0; // This will be implemented in BorrowingSummary
};


import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { Spinner } from "../ui/spinner";
import { useBorrowingForm } from "./borrowing/useBorrowingForm";
import { useBorrowingCalculations } from "./borrowing/useBorrowingCalculations";
import { BorrowingFormInputs } from "./borrowing/BorrowingFormInputs";
import { BorrowingLoanDetails } from "./borrowing/BorrowingLoanDetails";

interface BorrowingActionDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
}

export function BorrowingActionDialog({
  token,
  open,
  onClose
}: BorrowingActionDialogProps) {
  const { createBorrowingPosition } = useWallet();
  
  const {
    amount,
    invalidAmount,
    collateralAsset,
    setCollateralAsset,
    collateralAmount,
    invalidCollateral,
    minRequiredCollateral,
    projectedCost,
    loading,
    setLoading,
    apr,
    collateralOptions,
    maxCollateral,
    prices,
    handleAmountChange,
    handleCollateralChange,
    handleMinCollateralClick,
    handleMaxCollateralClick
  } = useBorrowingForm(token);

  const { collateralRatio } = useBorrowingCalculations(
    amount,
    collateralAmount,
    token,
    collateralAsset,
    prices
  );
  
  // Handle confirm button click
  const handleConfirm = async () => {
    const numAmount = parseFloat(amount);
    const numCollateral = parseFloat(collateralAmount);
    
    if (isNaN(numAmount) || numAmount <= 0) {
      return;
    }
    
    if (isNaN(numCollateral) || numCollateral < minRequiredCollateral || numCollateral > maxCollateral) {
      return;
    }
    
    setLoading(true);
    try {
      const success = await createBorrowingPosition(
        token,
        numAmount,
        apr,
        collateralAsset,
        numCollateral
      );
      
      if (success) {
        onClose();
      }
    } catch (error) {
      console.error("Error confirming borrowing:", error);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tomar empréstimo de {token}</DialogTitle>
        </DialogHeader>
        
        <BorrowingFormInputs
          token={token}
          amount={amount}
          invalidAmount={invalidAmount}
          collateralAsset={collateralAsset}
          collateralAmount={collateralAmount}
          invalidCollateral={invalidCollateral}
          minRequiredCollateral={minRequiredCollateral}
          maxCollateral={maxCollateral}
          collateralOptions={collateralOptions}
          onAmountChange={handleAmountChange}
          onCollateralAssetChange={setCollateralAsset}
          onCollateralChange={handleCollateralChange}
          onMinCollateralClick={handleMinCollateralClick}
          onMaxCollateralClick={handleMaxCollateralClick}
        />
        
        <BorrowingLoanDetails
          token={token}
          amount={amount}
          apr={apr}
          projectedCost={projectedCost}
          collateralRatio={collateralRatio}
          prices={prices}
          collateralAsset={collateralAsset}
          collateralAmount={collateralAmount}
        />
        
        <DialogFooter>
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={invalidAmount || amount === "" || 
                    invalidCollateral || collateralAmount === "" || 
                    !collateralAsset || loading}>
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? "Processando..." : "Confirmar operação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

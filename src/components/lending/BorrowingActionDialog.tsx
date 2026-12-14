
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWallet } from "@/contexts/WalletContext";
import { Spinner } from "../ui/spinner";
import { useBorrowingForm } from "./borrowing/useBorrowingForm";
import { useBorrowingCalculations } from "./borrowing/useBorrowingCalculations";
import { BorrowingFormInputs } from "./borrowing/BorrowingFormInputs";
import { BorrowingLoanDetails } from "./borrowing/BorrowingLoanDetails";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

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
  const { t } = useLanguage();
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
  
  // Handle confirm button click with improved error handling
  const handleConfirm = async () => {
    const numAmount = parseFloat(amount);
    const numCollateral = parseFloat(collateralAmount);
    
    // Basic validation
    if (isNaN(numAmount) || numAmount <= 0) {
      console.error("❌ [DIALOG] Invalid amount:", amount);
      return;
    }
    
    if (isNaN(numCollateral) || numCollateral < minRequiredCollateral || numCollateral > maxCollateral) {
      console.error("❌ [DIALOG] Invalid collateral:", { 
        collateralAmount: numCollateral, 
        minRequired: minRequiredCollateral, 
        maxAvailable: maxCollateral 
      });
      return;
    }
    
    console.log("🚀 [DIALOG] Starting borrowing operation:", {
      token,
      amount: numAmount,
      collateralAsset,
      collateralAmount: numCollateral,
      apr
    });
    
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
        console.log("✅ [DIALOG] Operation completed successfully");
        toast.success(fillMessage(t("borrow.toast.created"), numAmount, token));
        onClose();
      } else {
        console.error("❌ [DIALOG] Operation failed");
        toast.error(t("borrow.toast.createFail"));
      }
    } catch (error) {
      console.error("❌ [DIALOG] Error during operation:", error);
      toast.error(t("borrow.toast.processError"));
    } finally {
      setLoading(false);
    }
  };
  
  // Determine button state and text
  const isFormValid = !invalidAmount && amount !== "" && 
                     !invalidCollateral && collateralAmount !== "" && 
                     collateralAsset;
  
  const getButtonText = () => {
    if (loading) return t("common.processing");
    if (!isFormValid) return t("common.fillAllFields");
    return t("common.confirmOperation");
  };
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{fillMessage(t("borrow.dialogTitle"), token)}</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-4 py-2">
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
          </div>
        </ScrollArea>
        
        <DialogFooter className="flex-shrink-0">
          <Button onClick={onClose} variant="outline" disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={!isFormValid || loading}>
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {getButtonText()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

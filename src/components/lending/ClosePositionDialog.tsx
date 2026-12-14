
import React from "react";
import {
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "../ui/spinner";
import { useClosePositionDialog } from "./dialog/useClosePositionDialog";
import { PositionDescription } from "./dialog/PositionDescription";
import { OperationMessages } from "./dialog/OperationMessages";
import { useLanguage } from "@/contexts/LanguageContext";

interface ClosePositionDialogProps {
  positionId: string;
  type: "lending" | "borrowing";
  symbol: string;
  onOpenChange: (open: boolean) => void;
}

export function ClosePositionDialog({
  positionId,
  type,
  symbol,
  onOpenChange
}: ClosePositionDialogProps) {
  const { t } = useLanguage();
  const {
    loading,
    error,
    position,
    operationDetails,
    totalAmount,
    hasEnoughLiquidity,
    hasSufficientBalance,
    availableBalance,
    canProceed,
    handleClose,
    handleCancel
  } = useClosePositionDialog({ positionId, type, symbol, onOpenChange });
  
  if (!position) {
    return (
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("common.loading")}</AlertDialogTitle>
        </AlertDialogHeader>
        <Spinner className="mx-auto my-6" />
      </AlertDialogContent>
    );
  }
  
  const confirmLabel = type === "lending"
    ? t("lending.closeConfirmRedeem")
    : t("lending.closeConfirmPayment");
  
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{confirmLabel}</AlertDialogTitle>
        <PositionDescription
          type={type}
          totalAmount={totalAmount}
          symbol={symbol}
          position={position}
          hasEnoughLiquidity={hasEnoughLiquidity}
          hasSufficientBalance={hasSufficientBalance}
          availableBalance={availableBalance}
        />
      </AlertDialogHeader>
      
      <OperationMessages error={error} operationDetails={operationDetails} />
      
      <AlertDialogFooter>
        <AlertDialogCancel onClick={handleCancel} disabled={loading}>
          {t("common.cancel")}
        </AlertDialogCancel>
        <Button 
          variant={type === "lending" ? "default" : "destructive"}
          className="w-full"
          disabled={loading || !canProceed}
          onClick={handleClose}
        >
          {loading && <Spinner className="mr-2 h-4 w-4" />}
          {loading ? t("common.processing") : confirmLabel}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}

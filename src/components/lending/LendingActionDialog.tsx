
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
import { Spinner } from "../ui/spinner";
import { LiquidityInfo } from "./dialog/LiquidityInfo";
import { LendingAmountInput } from "./dialog/LendingAmountInput";
import { ProjectedEarnings } from "./dialog/ProjectedEarnings";
import { useLendingDialog } from "./dialog/useLendingDialog";
import { lendingUiBalance } from '@/lib/lending/lendingUiBalance';
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

interface LendingActionDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
}

export function LendingActionDialog({
  token,
  open,
  onClose
}: LendingActionDialogProps) {
  const { t } = useLanguage();
  const {
    amount,
    invalidAmount,
    loading,
    maxAmount,
    projectedEarnings,
    formattedLiquidity,
    amountUSD,
    formattedAmountUSD,
    totalAfterYear,
    formatNumber,
    handleAmountChange,
    handleMaxClick,
    handleConfirm
  } = useLendingDialog(token, onClose);
  const depositUi = lendingUiBalance(Number(amount), maxAmount);
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{fillMessage(t("lending.lendTokenTitle"), token)}</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-4 py-2">
            <LiquidityInfo formattedLiquidity={formattedLiquidity} />
            
            <LendingAmountInput 
              amount={amount}
              handleAmountChange={handleAmountChange}
              invalidAmount={invalidAmount}
              maxAmount={maxAmount}
              token={token}
              handleMaxClick={handleMaxClick}
              amountUSD={amountUSD}
              formattedAmountUSD={formattedAmountUSD}
            />
            
            <ProjectedEarnings 
              projectedEarnings={projectedEarnings}
              token={token}
              formatNumber={formatNumber}
              totalAfterYear={totalAfterYear}
            />
          </div>
        </ScrollArea>
        
        <DialogFooter className="flex-shrink-0">
          <Button onClick={onClose} variant="outline">
            {t("common.cancel")}
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={invalidAmount || depositUi.disabled || loading}>
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? t("common.processing") : t("common.confirmOperation")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


import { useState } from "react";
import { InsuranceConfirmationData } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";

export const useInsuranceConfirmation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationData, setConfirmationData] = useState<InsuranceConfirmationData | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const showConfirmation = (data: InsuranceConfirmationData, action: () => Promise<void>) => {
    setConfirmationData(data);
    setPendingAction(() => action);
    setIsOpen(true);
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;
    
    setIsLoading(true);
    try {
      await pendingAction();
      setIsOpen(false);
      setConfirmationData(null);
      setPendingAction(null);
    } catch (error) {
      console.error("Insurance confirmation error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsOpen(false);
    setConfirmationData(null);
    setPendingAction(null);
    setIsLoading(false);
  };

  return {
    isOpen,
    confirmationData,
    isLoading,
    showConfirmation,
    handleConfirm,
    handleCancel
  };
};

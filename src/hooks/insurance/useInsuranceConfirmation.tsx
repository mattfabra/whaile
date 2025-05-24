
import { useState } from "react";
import { InsuranceConfirmationData } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";

export const useInsuranceConfirmation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationData, setConfirmationData] = useState<InsuranceConfirmationData | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const showConfirmation = (data: InsuranceConfirmationData, action: () => Promise<void>) => {
    console.log("Showing insurance confirmation dialog with data:", data);
    setConfirmationData(data);
    setPendingAction(() => action);
    setIsOpen(true);
  };

  const handleConfirm = async () => {
    if (!pendingAction) {
      console.error("No pending action to execute");
      return;
    }
    
    console.log("Executing insurance confirmation action");
    setIsLoading(true);
    try {
      await pendingAction();
      console.log("Insurance action completed successfully");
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
    console.log("Insurance confirmation cancelled");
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

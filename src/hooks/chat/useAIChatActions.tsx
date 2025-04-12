
import { useState } from "react";
import { ActionParams } from "@/services/ai";
import { useAIChatTransactions } from "./useAIChatTransactions";

export function useAIChatActions(setMessages) {
  // Initial state for the pending action
  const [pendingAction, setPendingAction] = useState<ActionParams>({
    actionType: null,
    params: {}
  });
  
  // State for the confirmation dialog
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  
  // Hook for handling transactions
  const { executeAction } = useAIChatTransactions(pendingAction, setMessages);
  
  // Function to prepare and show the action confirmation dialog
  const handlePendingAction = (actionType: string, actionParams: Record<string, string>) => {
    setPendingAction({
      actionType,
      params: actionParams
    });
    
    setShowConfirmDialog(true);
  };
  
  return {
    pendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    executeAction,
    handlePendingAction
  };
}

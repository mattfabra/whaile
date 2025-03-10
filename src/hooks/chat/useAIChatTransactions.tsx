
import { useState } from "react";
import { ChatMessage } from "@/services/ai";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

export interface PendingAction {
  actionType: string | null;
  params: Record<string, string>;
}

/**
 * Hook to handle executing crypto transactions based on AI actions
 */
export const useAIChatTransactions = (
  pendingAction: PendingAction,
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) => {
  const {
    buyAsset,
    sellAsset,
    createStakingPosition,
    withdrawStaking,
    createLendingPosition,
    withdrawLending,
    createBorrowingPosition,
    repayBorrowing
  } = useWallet();
  
  const { toast } = useToast();

  const executeAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      let success = false;
      let confirmationMessage = "";
      const timestamp = new Date().toISOString();
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      switch (actionType) {
        case "BUY":
          if (params.symbol && (params.amount || params.usingAmount)) {
            const result = buyAsset(params.symbol, params.usingSymbol || "USDT", 
              Number(params.amount || 0), Number(params.usingAmount || 0));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Buy\n- Asset: ${params.amount || "~"} ${params.symbol}\n- Using: ${params.usingAmount || "~"} ${params.usingSymbol || "USDT"}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "SELL":
          if (params.symbol && params.amount) {
            const result = sellAsset(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Sell\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "STAKE":
          if (params.symbol && params.amount) {
            const result = createStakingPosition(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Stake\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "WITHDRAW_STAKE":
          if (params.symbol && params.amount) {
            const result = withdrawStaking(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Withdraw Stake\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "LEND":
          if (params.symbol && params.amount) {
            const result = createLendingPosition(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Lend\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "WITHDRAW_LENDING":
          if (params.symbol && params.amount) {
            const result = withdrawLending(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Withdraw Lending\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "BORROW":
          if (params.symbol && params.amount && params.collateralSymbol && params.collateralAmount) {
            const result = createBorrowingPosition(
              params.symbol, 
              Number(params.amount),
              params.collateralSymbol,
              Number(params.collateralAmount)
            );
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Borrow\n- Asset: ${params.amount} ${params.symbol}\n- Collateral: ${params.collateralAmount} ${params.collateralSymbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        case "REPAY_BORROWING":
          if (params.symbol && params.amount) {
            const result = repayBorrowing(params.symbol, Number(params.amount));
            success = result.success;
            
            confirmationMessage = `✅ Action completed: Repay\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`;
            
            if (!success) {
              confirmationMessage = `❌ Action failed: ${result.error}`;
            }
          }
          break;
          
        default:
          confirmationMessage = "Unknown action requested";
      }
      
      // Add confirmation message to chat
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: confirmationMessage
        }
      ]);
      
      // Also show toast
      if (success) {
        toast({
          title: `${actionType.replace("_", " ")} successful`,
          description: `Your ${actionType.toLowerCase().replace("_", " ")} transaction was completed.`,
        });
      } else {
        toast({
          title: `${actionType.replace("_", " ")} failed`,
          description: confirmationMessage.replace("❌ Action failed: ", ""),
          variant: "destructive"
        });
      }
      
    } catch (error) {
      console.error("Error executing action:", error);
      
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, there was an error processing your transaction. Please try again."
        }
      ]);
      
      toast({
        title: "Transaction error",
        description: "Failed to process your request. Please try again.",
        variant: "destructive"
      });
    }
  };

  return {
    executeAction
  };
};

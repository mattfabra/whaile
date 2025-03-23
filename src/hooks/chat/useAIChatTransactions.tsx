
import { useState } from "react";
import { ChatMessage } from "@/services/ai";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

export interface PendingAction {
  actionType: string | null;
  params: Record<string, string>;
}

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
    repayBorrowing,
    stakingPositions
  } = useWallet();
  
  const { toast } = useToast();

  const executeAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      let success = true;
      let errorMessage = "";
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      switch (actionType) {
        case "BUY":
          if (params.symbol && (params.amount || params.usingAmount)) {
            try {
              buyAsset(
                params.symbol,
                params.symbol, // Using symbol as name
                Number(params.amount || 0),
                Number(params.usingAmount || 0)
              );
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const buyConfirmation = success
              ? `✅ Action completed: Buy\n- Asset: ${params.amount || "~"} ${params.symbol}\n- Using: ${params.usingAmount || "~"} ${params.usingSymbol || "USDT"}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: buyConfirmation }]);
          }
          break;
          
        case "SELL":
          if (params.symbol && params.amount) {
            try {
              const price = 0; // Default price
              const name = params.symbol; // Using symbol as name
              sellAsset(params.symbol, Number(params.amount), price);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const sellConfirmation = success
              ? `✅ Action completed: Sell\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: sellConfirmation }]);
          }
          break;
          
        case "STAKE":
          if (params.symbol && params.amount) {
            try {
              const apy = params.apy ? Number(params.apy) : 5; // Default APY is 5%
              createStakingPosition(params.symbol, Number(params.amount), apy);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const stakeConfirmation = success
              ? `✅ Action completed: Stake\n- Asset: ${params.amount} ${params.symbol}\n- APY: ${params.apy || "5"}%\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: stakeConfirmation }]);
          }
          break;
          
        case "WITHDRAW_STAKE":
          // Find the staking position by ID or symbol
          if (params.id) {
            // Withdrawal by ID
            try {
              withdrawStaking(params.id, Number(params.amount));
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const withdrawStakeConfirmation = success
              ? `✅ Action completed: Withdraw Stake\n- Position ID: ${params.id}\n- Amount: ${params.amount}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: withdrawStakeConfirmation }]);
          }
          else if (params.symbol) {
            // Find staking position by symbol
            const position = stakingPositions.find(pos => pos.asset === params.symbol);
            if (position) {
              try {
                withdrawStaking(position.id, Number(params.amount));
              } catch (e) {
                success = false;
                errorMessage = e instanceof Error ? e.message : 'Transaction failed';
              }
              
              const withdrawStakeConfirmation = success
                ? `✅ Action completed: Withdraw Stake\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`
                : `❌ Action failed: ${errorMessage}`;
              
              setMessages(prev => [...prev, { role: "assistant", content: withdrawStakeConfirmation }]);
            } else {
              success = false;
              errorMessage = `No staking position found for ${params.symbol}`;
              
              setMessages(prev => [...prev, { 
                role: "assistant", 
                content: `❌ Action failed: ${errorMessage}` 
              }]);
            }
          }
          break;
          
        case "LEND":
          if (params.symbol && params.amount) {
            try {
              const apy = 3; // Example APY
              const name = params.symbol; // Using symbol as name
              createLendingPosition(params.symbol, Number(params.amount), apy);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const lendConfirmation = success
              ? `✅ Action completed: Lend\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: lendConfirmation }]);
          }
          break;
          
        case "WITHDRAW_LENDING":
          if (params.symbol && params.amount) {
            try {
              withdrawLending(params.symbol, Number(params.amount));
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const withdrawLendingConfirmation = success
              ? `✅ Action completed: Withdraw Lending\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: withdrawLendingConfirmation }]);
          }
          break;
          
        case "BORROW":
          if (params.symbol && params.amount && params.collateralSymbol && params.collateralAmount) {
            try {
              const apr = 7; // Example APR
              createBorrowingPosition(
                params.symbol, 
                Number(params.amount),
                apr,
                params.collateralSymbol,
                Number(params.collateralAmount)
              );
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const borrowConfirmation = success
              ? `✅ Action completed: Borrow\n- Asset: ${params.amount} ${params.symbol}\n- Collateral: ${params.collateralAmount} ${params.collateralSymbol}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: borrowConfirmation }]);
          }
          break;
          
        case "REPAY_BORROWING":
          if (params.symbol && params.amount) {
            try {
              repayBorrowing(params.symbol, Number(params.amount));
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transaction failed';
            }
            
            const repayConfirmation = success
              ? `✅ Action completed: Repay\n- Asset: ${params.amount} ${params.symbol}\n- Time: ${formattedTime}`
              : `❌ Action failed: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: repayConfirmation }]);
          }
          break;
          
        default:
          setMessages(prev => [...prev, {
            role: "assistant",
            content: "Unknown action requested"
          }]);
      }
      
      // Show toast notification
      if (success) {
        toast({
          title: `${actionType.replace("_", " ")} successful`,
          description: `Your ${actionType.toLowerCase().replace("_", " ")} transaction was completed.`,
        });
      } else {
        toast({
          title: `${actionType.replace("_", " ")} failed`,
          description: errorMessage,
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


import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto";
import { useToast } from "@/hooks/use-toast";
import { ChatMessage } from "@/services/ai";

/**
 * Hook to handle AI chat transaction execution
 */
export const useAIChatTransactions = (
  pendingAction: {
    actionType: string | null;
    params: Record<string, string>;
  },
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) => {
  const wallet = useWallet();
  const { getPriceBySymbol } = useCryptoPrices();
  const { toast } = useToast();

  const executeAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      switch (actionType) {
        case "BUY":
          const buyPrice = getPriceBySymbol(params.symbol)?.price || 0;
          if (buyPrice) {
            const buyAmount = parseFloat(params.amount);
            wallet.buyAsset(
              params.symbol, 
              params.symbol, // simplified name
              buyAmount,
              buyPrice
            );
          }
          break;
        
        case "SELL":
          const sellPrice = getPriceBySymbol(params.symbol)?.price || 0;
          if (sellPrice) {
            const sellAmount = parseFloat(params.amount);
            wallet.sellAsset(
              params.symbol,
              sellAmount,
              sellPrice
            );
          }
          break;
        
        case "STAKE":
          const stakeAmount = parseFloat(params.amount);
          wallet.createStakingPosition(
            params.symbol,
            stakeAmount,
            4.5 // default APY
          );
          break;
        
        case "LEND":
          const lendAmount = parseFloat(params.amount);
          wallet.createLendingPosition(
            params.symbol,
            lendAmount,
            6.8 // default APY
          );
          break;
        
        case "BORROW":
          const borrowAmount = parseFloat(params.amount);
          const collateralAmount = parseFloat(params.collateralAmount);
          wallet.createBorrowingPosition(
            params.symbol,
            borrowAmount,
            8.5, // default APR
            params.collateralSymbol,
            collateralAmount
          );
          break;
        
        case "WITHDRAW_STAKE":
          const stakeId = wallet.stakingPositions.find(
            pos => pos.asset === params.symbol
          )?.id;
          
          if (stakeId) {
            const withdrawAmount = parseFloat(params.amount);
            wallet.withdrawStaking(stakeId, withdrawAmount);
          } else {
            toast({
              title: "Error",
              description: `No staking position found for ${params.symbol}`,
              variant: "destructive"
            });
          }
          break;
        
        case "WITHDRAW_LENDING":
          const lendId = wallet.lendingPositions.find(
            pos => pos.asset === params.symbol
          )?.id;
          
          if (lendId) {
            const withdrawAmount = parseFloat(params.amount);
            wallet.withdrawLending(lendId, withdrawAmount);
          } else {
            toast({
              title: "Error",
              description: `No lending position found for ${params.symbol}`,
              variant: "destructive"
            });
          }
          break;
        
        case "REPAY_BORROWING":
          const borrowId = wallet.borrowingPositions.find(
            pos => pos.asset === params.symbol
          )?.id;
          
          if (borrowId) {
            const repayAmount = parseFloat(params.amount);
            wallet.repayBorrowing(borrowId, repayAmount);
          } else {
            toast({
              title: "Error",
              description: `No borrowing position found for ${params.symbol}`,
              variant: "destructive"
            });
          }
          break;
          
        default:
          toast({
            title: "Unsupported Action",
            description: `Action type ${actionType} is not supported yet.`,
            variant: "destructive"
          });
      }
      
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: `✅ Action completed: ${actionType.replace("_", " ").toLowerCase()}`
        }
      ]);
      
    } catch (error) {
      console.error("Error executing action:", error);
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: `❌ Error: ${error instanceof Error ? error.message : "Something went wrong"}`
        }
      ]);
    }
  };

  return {
    executeAction
  };
};

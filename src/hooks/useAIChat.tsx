
import { useState, useRef, useEffect } from "react";
import { 
  sendMessageToOpenAI, 
  ChatMessage, 
  parseActionFromResponse 
} from "@/services/openAIService";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/cryptoService";
import { useToast } from "@/hooks/use-toast";

export const useAIChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    actionType: string | null;
    params: Record<string, string>;
  }>({ actionType: null, params: {} });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const wallet = useWallet();
  const { prices, getPriceBySymbol } = useCryptoPrices();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    
    const userMessage: ChatMessage = {
      role: "user",
      content: inputValue,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    
    try {
      const aiResponse = await sendMessageToOpenAI([...messages, userMessage]);
      const { actionType, params } = parseActionFromResponse(aiResponse);
      
      // Add AI response to chat
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: aiResponse }
      ]);
      
      // If an action was detected, prompt for confirmation
      if (actionType) {
        setPendingAction({ actionType, params });
        setShowConfirmDialog(true);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const executeAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      // Execute the appropriate wallet action based on the action type
      switch (actionType) {
        case "BUY":
          const buyPrice = getPriceBySymbol(params.symbol)?.price || 0;
          if (buyPrice) {
            const buyAmount = parseFloat(params.amount);
            const cost = buyAmount * buyPrice;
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
          // Find position ID for staking position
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
          // Find position ID for lending position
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
          // Find position ID for borrowing position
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
      
      // Add a system message to confirm the action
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
  
  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  return {
    isOpen,
    setIsOpen,
    isMinimized,
    setIsMinimized,
    messages,
    setMessages,
    inputValue,
    setInputValue,
    isLoading,
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    executeAction,
    handleSendMessage,
    handleKeyPress,
    scrollAreaRef
  };
};

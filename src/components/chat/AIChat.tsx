
import React, { useState, useRef, useEffect } from "react";
import { 
  MessageCircle, 
  Send, 
  X, 
  MinusCircle, 
  MaximizeIcon,
  GraduationCap
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  sendMessageToOpenAI, 
  ChatMessage, 
  parseActionFromResponse, 
  stripActionTags 
} from "@/services/openAIService";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/cryptoService";
import { ActionConfirmDialog } from "./ActionConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export const AIChat: React.FC = () => {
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

  // Render message content with formatted text
  const renderMessageContent = (content: string) => {
    // Strip action tags for display
    const displayContent = stripActionTags(content);
    
    // Split by newlines and convert to paragraphs
    return displayContent.split("\n").map((paragraph, i) => (
      <p key={i} className={paragraph.trim() === "" ? "h-4" : ""}>
        {paragraph}
      </p>
    ));
  };

  if (!isOpen) {
    return (
      <Button
        className="fixed bottom-4 right-4 rounded-full p-3 shadow-lg"
        size="icon"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <>
      <div
        className={`fixed bottom-4 right-4 shadow-lg rounded-lg overflow-hidden bg-background border border-border transition-all duration-300 ease-in-out ${
          isMinimized ? "w-64 h-12" : "w-80 sm:w-96 h-[500px]"
        }`}
      >
        {/* Header */}
        <div className="p-3 border-b flex justify-between items-center bg-muted/50">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">AI Assistant</h3>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsMinimized(!isMinimized)}
            >
              {isMinimized ? <MaximizeIcon className="h-4 w-4" /> : <MinusCircle className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Chat contents (hidden when minimized) */}
        {!isMinimized && (
          <>
            {/* Messages */}
            <ScrollArea className="flex-1 h-[400px]" ref={scrollAreaRef}>
              <div className="p-4 space-y-4">
                {/* Default greeting */}
                {messages.length === 0 && (
                  <div className="bg-muted/30 p-3 rounded-lg">
                    <p className="text-sm">
                      Hello! I'm your AI Assistant. I can help you with trading, investments, market info, and executing actions on the platform. How can I assist you today?
                    </p>
                  </div>
                )}

                {/* Chat messages */}
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex flex-col ${
                      message.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/50 text-foreground"
                      }`}
                    >
                      <div className="prose prose-sm max-w-none dark:prose-invert">
                        {renderMessageContent(message.content)}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex items-start space-x-2">
                    <div className="space-y-2 max-w-[75%]">
                      <Skeleton className="h-4 w-[250px]" />
                      <Skeleton className="h-4 w-[200px]" />
                      <Skeleton className="h-4 w-[170px]" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-3 border-t">
              <div className="flex space-x-2">
                <Input
                  placeholder="Type a message..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputValue.trim()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                <Badge variant="outline" className="text-xs mr-1">
                  2025 DEX
                </Badge>
                Ask for market info or trade with natural language commands
              </div>
            </div>
          </>
        )}
      </div>

      {/* Confirmation Dialog */}
      <ActionConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        actionType={pendingAction.actionType || ""}
        params={pendingAction.params}
        onConfirm={executeAction}
      />
    </>
  );
};

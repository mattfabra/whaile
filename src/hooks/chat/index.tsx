
import { useAIChatState } from "./useAIChatState";
import { useAIChatActions } from "./useAIChatActions";
import { useAIChatTransactions } from "./useAIChatTransactions";
import { useScrollToBottom } from "./useScrollToBottom";

/**
 * Main AI Chat hook that combines all the sub-hooks
 */
export const useAIChat = () => {
  // Get UI state
  const {
    isOpen,
    setIsOpen,
    isMinimized,
    setIsMinimized,
    messages,
    setMessages,
    inputValue,
    setInputValue,
    isLoading,
    setIsLoading,
    isDialogOpen,
    isFeatureDialogOpen,
    isMobile,
    scrollAreaRef
  } = useAIChatState();

  // Get action handlers
  const {
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    handleSendMessage: sendMessage,
    handleKeyPress: keyPress
  } = useAIChatActions(messages, setMessages, setIsLoading);

  // Get transaction handlers
  const { executeAction } = useAIChatTransactions(pendingAction, setMessages);

  // Setup auto-scrolling
  useScrollToBottom(messages, scrollAreaRef);

  // Wrap the handlers to include the current input value
  const handleSendMessage = () => sendMessage(inputValue);
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => keyPress(e, inputValue);

  return {
    // UI state
    isOpen,
    setIsOpen,
    isMinimized,
    setIsMinimized,
    messages,
    setMessages,
    inputValue,
    setInputValue,
    isLoading,
    isDialogOpen,
    isFeatureDialogOpen,
    isMobile,
    
    // Action state
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    
    // Handlers
    executeAction,
    handleSendMessage,
    handleKeyPress,
    
    // Refs
    scrollAreaRef
  };
};

export * from "./useAIChatState";
export * from "./useAIChatActions";
export * from "./useAIChatTransactions";
export * from "./useScrollToBottom";

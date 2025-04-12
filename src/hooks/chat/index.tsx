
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
    scrollAreaRef
  } = useAIChatState();

  // Get action handlers
  const {
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    handlePendingAction,
    handleSendMessage,
    handleKeyPress,
    executeAction
  } = useAIChatActions(setMessages, setIsLoading);

  // Setup auto-scrolling
  useScrollToBottom(messages, scrollAreaRef);

  // Wrap the handlers to include the current input value
  const handleSubmit = () => handleSendMessage(inputValue);
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => handleKeyPress(e, inputValue);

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
    
    // Action state
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    
    // Handlers
    executeAction,
    handlePendingAction,
    handleSendMessage: handleSubmit,
    handleKeyPress: handleKeyDown,
    
    // Refs
    scrollAreaRef
  };
};

export * from "./useAIChatState";
export * from "./useAIChatActions";
export * from "./useAIChatTransactions";
export * from "./useScrollToBottom";


import { useState } from "react";
import { ActionParams } from "@/services/ai";
import { useAIChatTransactions } from "./useAIChatTransactions";
import { ChatMessage } from "@/services/ai/types";

export function useAIChatActions(setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>, setIsLoading?: React.Dispatch<React.SetStateAction<boolean>>) {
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
  
  // Function to handle sending a message
  const handleSendMessage = (inputValue: string) => {
    if (!inputValue.trim()) return;
    
    if (setIsLoading) setIsLoading(true);
    
    // Add user message to the chat
    setMessages(prev => [...prev, { role: "user", content: inputValue }]);
    
    // TODO: Here you would typically process the message with an AI service
    // and then add the AI's response to the messages
    
    // Simulate AI response for now
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Olá! Como posso ajudar com suas operações financeiras hoje?" }
      ]);
      
      if (setIsLoading) setIsLoading(false);
    }, 1000);
  };
  
  // Function to handle key press events
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>, inputValue: string) => {
    if (e.key === "Enter" && !e.shiftKey && inputValue.trim()) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };
  
  return {
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    executeAction,
    handlePendingAction,
    handleSendMessage,
    handleKeyPress
  };
}

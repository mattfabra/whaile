
import { useState } from "react";
import { ActionParams } from "@/services/ai";
import { useAIChatTransactions } from "./useAIChatTransactions";
import { ChatMessage } from "@/services/ai/types";
import { sendMessageToHuggingFace } from "@/services/ai/huggingfaceService";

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
  const handleSendMessage = async (inputValue: string) => {
    if (!inputValue.trim()) return;
    
    if (setIsLoading) setIsLoading(true);
    
    // Add user message to the chat
    setMessages(prev => [...prev, { role: "user", content: inputValue }]);
    
    try {
      // Get all previous messages to maintain context
      const allMessages = await setMessages(prev => {
        // Process the message with the Hugging Face AI service
        sendMessageToHuggingFace(prev.concat({ role: "user", content: inputValue }))
          .then((response) => {
            // Check if the response contains an action tag
            const actionMatch = response.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
            
            if (actionMatch) {
              // Parse the action and params from the response
              const actionType = actionMatch[1];
              const actionParamsStr = actionMatch[2].trim();
              
              // Parse params from key=value pairs
              const params: Record<string, string> = {};
              actionParamsStr.split(/\s+/).forEach(pair => {
                const [key, value] = pair.split('=');
                if (key && value) {
                  params[key] = value;
                }
              });
              
              // Prepare for confirmation
              if (actionType && Object.keys(params).length > 0) {
                handlePendingAction(actionType, params);
              }
            }
            
            // Add AI response to the chat
            setMessages(prevMsgs => [...prevMsgs, { role: "assistant", content: response }]);
            if (setIsLoading) setIsLoading(false);
          })
          .catch(error => {
            console.error("Error getting AI response:", error);
            setMessages(prevMsgs => [...prevMsgs, { 
              role: "assistant", 
              content: "Desculpe, tive um problema ao processar sua solicitação. Poderia tentar novamente?" 
            }]);
            if (setIsLoading) setIsLoading(false);
          });
          
        return prev;
      });
    } catch (error) {
      console.error("Error in handleSendMessage:", error);
      if (setIsLoading) setIsLoading(false);
    }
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

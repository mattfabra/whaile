
import { useState, useCallback, useRef } from "react";
import { ActionParams, parseActionFromResponse, isActionComplete, getMissingParameters, formatMissingParamsQuestion } from "@/services/ai";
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
  
  // Prevent duplicate messages by tracking the last action processed
  const lastActionRef = useRef<string | null>(null);
  
  // Function to prepare and show the action confirmation dialog
  const handlePendingAction = useCallback((actionType: string, actionParams: Record<string, string>) => {
    setPendingAction({
      actionType,
      params: actionParams
    });
    
    // Check if the action is complete before showing the confirmation dialog
    if (isActionComplete(actionType, actionParams)) {
      setShowConfirmDialog(true);
    } else {
      // If action is incomplete, ask for missing info
      const missingParams = getMissingParameters(actionType, actionParams);
      const question = formatMissingParamsQuestion(actionType, missingParams);
      
      // Add question to chat
      setMessages(prevMsgs => [...prevMsgs, { 
        role: "assistant", 
        content: question 
      }]);
      
      if (setIsLoading) setIsLoading(false);
    }
  }, [setMessages, setIsLoading]);
  
  // Function to handle sending a message
  const handleSendMessage = useCallback(async (inputValue: string) => {
    if (!inputValue.trim()) return;
    
    if (setIsLoading) setIsLoading(true);
    
    // Get current messages before adding the new one
    let currentMessages: ChatMessage[] = [];
    setMessages(prev => {
      currentMessages = [...prev];
      return [...prev, { role: "user", content: inputValue }];
    });
    
    try {
      // Process the message with the Hugging Face AI service
      sendMessageToHuggingFace([...currentMessages, { role: "user", content: inputValue }])
        .then((response) => {
          // Check if the response contains an action tag
          const actionMatch = parseActionFromResponse(response);
          
          if (actionMatch && actionMatch.actionType) {
            // Generate a unique action identifier to prevent duplicates
            const actionId = `${actionMatch.actionType}-${Date.now()}`;
            
            // Only process if this is not a duplicate of the immediately preceding action
            if (actionId !== lastActionRef.current) {
              lastActionRef.current = actionId;
              
              // Strip the action tag from the visible response
              const cleanResponse = response.replace(/\[ACTION:[^\]]+\].*$/, '').trim();
              
              // Only add the response without action tag to chat
              setMessages(prevMsgs => [...prevMsgs, { 
                role: "assistant", 
                content: cleanResponse
              }]);
              
              // Prepare for confirmation
              handlePendingAction(actionMatch.actionType, actionMatch.params);
            }
          } else {
            // Regular response without action - add to chat
            setMessages(prevMsgs => [...prevMsgs, { 
              role: "assistant", 
              content: response 
            }]);
          }
          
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
    } catch (error) {
      console.error("Error in handleSendMessage:", error);
      if (setIsLoading) setIsLoading(false);
    }
  }, [setMessages, setIsLoading, handlePendingAction]);
  
  // Function to handle key press events
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>, inputValue: string) => {
    if (e.key === "Enter" && !e.shiftKey && inputValue.trim()) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  }, [handleSendMessage]);
  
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

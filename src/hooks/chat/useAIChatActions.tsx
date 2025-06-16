
import { useState, useCallback, useRef } from "react";
import { ActionParams, parseActionFromResponse, isActionComplete, getMissingParameters, formatMissingParamsQuestion } from "@/services/ai";
import { useAIChatTransactions } from "./useAIChatTransactions";
import { ChatMessage } from "@/services/ai/types";
import { sendMessageToHuggingFace } from "@/services/ai/huggingfaceService";
import { useAlfredWalletData } from "./useAlfredWalletData";

export function useAIChatActions(setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>, setIsLoading?: React.Dispatch<React.SetStateAction<boolean>>) {
  // Integração com dados da carteira
  const { wallet } = useAlfredWalletData();
  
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
  
  // Define which actions should open pop-up directly without chat message
  const isTransactionalAction = (actionType: string): boolean => {
    const transactionalActions = [
      'SWAP', 'BUY', 'SELL',
      'STAKE', 'WITHDRAW_STAKE',
      'LEND', 'WITHDRAW_LENDING',
      'BORROW', 'REPAY_BORROWING',
      'TRANSFER',
      'ACTIVATE_INSURANCE'
    ];
    return transactionalActions.includes(actionType);
  };
  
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
    
    // Don't send messages if wallet is not available yet
    if (!wallet) {
      console.warn("🚨 Alfred: Cannot send message - wallet context not available");
      if (setIsLoading) setIsLoading(false);
      return;
    }
    
    if (setIsLoading) setIsLoading(true);
    
    // Get current messages before adding the new one
    let currentMessages: ChatMessage[] = [];
    setMessages(prev => {
      currentMessages = [...prev];
      return [...prev, { role: "user", content: inputValue }];
    });
    
    try {
      // Process the message with the enhanced Alfred Brain service
      const response = await sendMessageToHuggingFace([...currentMessages, { role: "user", content: inputValue }], wallet);
      
      // Check if the response contains an action tag
      const actionMatch = parseActionFromResponse(response);
      
      if (actionMatch && actionMatch.actionType) {
        // Generate a unique action identifier to prevent duplicates
        const actionId = `${actionMatch.actionType}-${Date.now()}`;
        
        // Only process if this is not a duplicate of the immediately preceding action
        if (actionId !== lastActionRef.current) {
          lastActionRef.current = actionId;
          
          // Check if this is a transactional action that should open pop-up directly
          const isTransactional = isTransactionalAction(actionMatch.actionType);
          
          if (isTransactional && isActionComplete(actionMatch.actionType, actionMatch.params)) {
            // For transactional actions that are complete, DON'T add message to chat
            // Just open the pop-up directly
            handlePendingAction(actionMatch.actionType, actionMatch.params);
          } else {
            // For non-transactional actions OR incomplete actions, add message to chat
            const cleanResponse = response.replace(/\[ACTION:[^\]]+\].*$/, '').trim();
            
            setMessages(prevMsgs => [...prevMsgs, { 
              role: "assistant", 
              content: cleanResponse
            }]);
            
            // If it's an incomplete transactional action, still handle it for missing params
            if (isTransactional) {
              handlePendingAction(actionMatch.actionType, actionMatch.params);
            }
          }
        }
      } else {
        // Regular response without action - add to chat
        setMessages(prevMsgs => [...prevMsgs, { 
          role: "assistant", 
          content: response 
        }]);
      }
      
      if (setIsLoading) setIsLoading(false);
    } catch (error) {
      console.error("Error getting AI response:", error);
      setMessages(prevMsgs => [...prevMsgs, { 
        role: "assistant", 
        content: "Desculpe, tive um problema ao processar sua solicitação. Poderia tentar novamente?" 
      }]);
      if (setIsLoading) setIsLoading(false);
    }
  }, [setMessages, setIsLoading, handlePendingAction, wallet]);
  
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

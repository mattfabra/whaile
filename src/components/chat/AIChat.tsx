
import React, { useEffect, useState, useCallback } from "react";
import { ActionConfirmDialog } from "./ActionConfirmDialog";
import { ChatHeader } from "./ChatHeader";
import { ChatMessages } from "./ChatMessages";
import { ChatInput } from "./ChatInput";
import { useAIChat } from "@/hooks/chat";
import { useLocation } from "react-router-dom";
import { CSSProperties } from "react";

export const AIChat: React.FC = () => {
  const {
    isOpen,
    setIsOpen,
    isMinimized,
    setIsMinimized,
    messages,
    inputValue,
    setInputValue,
    isLoading,
    pendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    executeAction,
    handleSendMessage,
    handleKeyPress,
    scrollAreaRef
  } = useAIChat();
  
  // State to track if a dialog is open
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // Check for dialog elements being visible - optimized with useCallback
  const checkForDialogs = useCallback(() => {
    const dialogOverlay = document.querySelector('[data-radix-dialog-overlay]');
    setIsDialogOpen(!!dialogOverlay);
  }, []);
  
  // Setup mutation observer only once
  useEffect(() => {
    // Run on mount
    checkForDialogs();
    
    const observer = new MutationObserver(checkForDialogs);
    observer.observe(document.body, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state']
    });
    
    return () => observer.disconnect();
  }, [checkForDialogs]);

  // Track location changes and minimize chat
  const location = useLocation();
  useEffect(() => {
    setIsMinimized(true);
  }, [location.pathname, setIsMinimized]);

  // Memoize the style calculation to avoid recalculating on every render
  const getChatContainerStyle = useCallback((): CSSProperties => {
    const baseStyles: CSSProperties = {
      maxHeight: isMinimized ? '50px' : isDialogOpen ? '250px' : '450px',
      transition: 'all 0.3s ease-in-out',
    };
    
    if (isDialogOpen) {
      // When dialog is open, position the chat at the bottom without overlapping
      return {
        ...baseStyles,
        position: 'fixed',
        bottom: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: '425px',
        borderRadius: '0.5rem',
        zIndex: 50,
      };
    }
    
    // Default positioning
    return {
      ...baseStyles,
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: '36rem',
      borderTopLeftRadius: '0.5rem',
      borderTopRightRadius: '0.5rem',
      zIndex: 50,
    };
  }, [isMinimized, isDialogOpen]);

  const chatStyle = getChatContainerStyle();

  return (
    <>
      <div 
        style={chatStyle}
        className="shadow-lg overflow-hidden bg-background border border-primary/20 py-0 px-0 my-0"
      >
        <ChatHeader isMinimized={isMinimized} setIsMinimized={setIsMinimized} setIsOpen={setIsOpen} />

        {/* Chat contents (hidden when minimized) */}
        {!isMinimized && (
          <>
            <ChatMessages messages={messages} isLoading={isLoading} scrollAreaRef={scrollAreaRef} />
            <ChatInput 
              inputValue={inputValue} 
              setInputValue={setInputValue} 
              handleSendMessage={handleSendMessage} 
              handleKeyPress={handleKeyPress} 
              isLoading={isLoading} 
            />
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

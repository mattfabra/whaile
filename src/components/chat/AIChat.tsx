
import React, { useEffect, useState } from "react";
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
  
  // Check for dialog elements being visible
  useEffect(() => {
    const checkForDialogs = () => {
      const dialogOverlay = document.querySelector('[data-radix-dialog-overlay]');
      const dialogContent = document.querySelector('[data-radix-dialog-content]');
      setIsDialogOpen(!!dialogOverlay && !!dialogContent);
    };
    
    // Run on mount and setup a mutation observer
    checkForDialogs();
    
    const observer = new MutationObserver(checkForDialogs);
    observer.observe(document.body, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state', 'style', 'class']
    });
    
    return () => observer.disconnect();
  }, []);

  // Track location changes and minimize chat
  const location = useLocation();
  useEffect(() => {
    setIsMinimized(true);
  }, [location.pathname, setIsMinimized]);

  // Determine position and size based on dialog presence
  const getChatContainerStyle = (): CSSProperties => {
    // Base styles for both modes
    const baseStyles: CSSProperties = {
      maxHeight: isMinimized ? '50px' : isDialogOpen ? '180px' : '450px',
      transition: 'all 0.3s ease-in-out',
      zIndex: 50,
    };
    
    if (isDialogOpen) {
      // When dialog is open, position at the bottom of the dialog
      return {
        ...baseStyles,
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 48px)',
        maxWidth: '400px',
        borderRadius: '0.75rem',
        boxShadow: '0 0 10px rgba(0, 0, 255, 0.3)'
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
      borderTopLeftRadius: '0.75rem',
      borderTopRightRadius: '0.75rem',
    };
  };

  return (
    <>
      <div 
        style={getChatContainerStyle()}
        className={`shadow-lg overflow-hidden bg-background border border-primary/20 py-0 px-0 my-0 ${isDialogOpen ? 'dialog-mode' : ''}`}
      >
        <ChatHeader isMinimized={isMinimized} setIsMinimized={setIsMinimized} setIsOpen={setIsOpen} />

        {/* Chat contents (hidden when minimized) */}
        {!isMinimized && (
          <>
            <ChatMessages 
              messages={messages} 
              isLoading={isLoading} 
              scrollAreaRef={scrollAreaRef} 
            />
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

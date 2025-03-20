
import React, { useEffect, useState } from "react";
import { ActionConfirmDialog } from "./ActionConfirmDialog";
import { ChatHeader } from "./ChatHeader";
import { ChatMessages } from "./ChatMessages";
import { ChatInput } from "./ChatInput";
import { useAIChat } from "@/hooks/chat";
import { useLocation } from "react-router-dom";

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
      setIsDialogOpen(!!dialogOverlay);
    };
    
    // Run on mount and setup a mutation observer
    checkForDialogs();
    
    const observer = new MutationObserver(checkForDialogs);
    observer.observe(document.body, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state']
    });
    
    return () => observer.disconnect();
  }, []);

  // Track location changes and minimize chat
  const location = useLocation();
  useEffect(() => {
    setIsMinimized(true);
  }, [location.pathname, setIsMinimized]);

  // Determine max height based on dialog presence
  const getMaxHeight = () => {
    if (isMinimized) return '50px';
    if (isDialogOpen) return '250px'; // Limited height when dialog is open
    return '450px'; // Full height when no dialog
  };

  return (
    <>
      <div 
        style={{
          maxHeight: getMaxHeight(),
          bottom: isDialogOpen ? '16px' : '0' // Add some space at bottom when dialog is open
        }} 
        className={`fixed left-1/2 transform -translate-x-1/2 z-50 max-w-xl w-full mx-auto shadow-lg rounded-t-lg overflow-hidden bg-background border border-primary/20 transition-all duration-300 ease-in-out py-0 px-0 my-0 ${
          isDialogOpen ? 'w-[calc(100%-32px)]' : 'w-full'
        }`}
      >
        <ChatHeader isMinimized={isMinimized} setIsMinimized={setIsMinimized} setIsOpen={setIsOpen} />

        {/* Chat contents (hidden when minimized) */}
        {!isMinimized && (
          <>
            <ChatMessages messages={messages} isLoading={isLoading} scrollAreaRef={scrollAreaRef} />
            <ChatInput inputValue={inputValue} setInputValue={setInputValue} handleSendMessage={handleSendMessage} handleKeyPress={handleKeyPress} isLoading={isLoading} />
          </>
        )}
      </div>

      {/* Confirmation Dialog */}
      <ActionConfirmDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog} actionType={pendingAction.actionType || ""} params={pendingAction.params} onConfirm={executeAction} />
    </>
  );
};


import React, { useEffect } from "react";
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

  // Track location changes and minimize chat
  const location = useLocation();
  useEffect(() => {
    setIsMinimized(true);
  }, [location.pathname, setIsMinimized]);

  // Fixed chat interface at the bottom that remains visible even during popups
  return (
    <>
      <div style={{
        maxHeight: isMinimized ? '50px' : '450px'
      }} className="fixed bottom-0 left-1/2 transform -translate-x-1/2 z-50 max-w-xl w-full mx-auto shadow-lg rounded-t-lg overflow-hidden bg-background border border-primary/20 transition-all duration-300 ease-in-out py-0 px-0 my-0">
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

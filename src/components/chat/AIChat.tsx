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

  // Track location changes
  const location = useLocation();
  useEffect(() => {
    // Keep it visible but minimized on page changes
    setIsMinimized(true);
  }, [location.pathname, setIsMinimized]);

  return (
    <>
      <div
        className="fixed bottom-0 left-0 right-0 mx-auto z-50 max-w-full w-full shadow-lg rounded-t-lg overflow-hidden bg-background border border-border transition-all duration-300 ease-in-out"
        style={{ 
          maxHeight: isMinimized ? '60px' : '350px',
          height: isMinimized ? '60px' : '350px'
        }}
      >
        <ChatHeader 
          isMinimized={isMinimized} 
          setIsMinimized={setIsMinimized} 
          setIsOpen={setIsOpen} 
        />

        {/* Always show input box, even when minimized */}
        <div className={`absolute bottom-0 left-0 right-0 transition-all duration-300 ${isMinimized ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <ChatInput
            inputValue={inputValue}
            setInputValue={setInputValue}
            handleSendMessage={handleSendMessage}
            handleKeyPress={handleKeyPress}
            isLoading={isLoading}
          />
        </div>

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

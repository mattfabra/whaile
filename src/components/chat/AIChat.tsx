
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

  // Always visible chat interface at the bottom center
  return (
    <>
      <div
        className="fixed bottom-0 left-0 right-0 mx-auto z-50 max-w-xl shadow-lg rounded-t-lg overflow-hidden bg-background border border-border transition-all duration-300 ease-in-out"
        style={{ maxHeight: isMinimized ? '50px' : '450px' }}
      >
        <ChatHeader 
          isMinimized={isMinimized} 
          setIsMinimized={setIsMinimized} 
          setIsOpen={setIsOpen} 
        />

        {/* Chat contents (hidden when minimized) */}
        {!isMinimized ? (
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
        ) : (
          <ChatInput
            inputValue={inputValue}
            setInputValue={setInputValue}
            handleSendMessage={handleSendMessage}
            handleKeyPress={handleKeyPress}
            isLoading={isLoading}
            isMinimized={true}
          />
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

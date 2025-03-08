
import React from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionConfirmDialog } from "./ActionConfirmDialog";
import { ChatHeader } from "./ChatHeader";
import { ChatMessages } from "./ChatMessages";
import { ChatInput } from "./ChatInput";
import { useAIChat } from "@/hooks/useAIChat";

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

  if (!isOpen) {
    return (
      <Button
        className="fixed bottom-4 right-4 rounded-full p-3 shadow-lg"
        size="icon"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <>
      <div
        className={`fixed bottom-4 right-4 shadow-lg rounded-lg overflow-hidden bg-background border border-border transition-all duration-300 ease-in-out ${
          isMinimized ? "w-64 h-12" : "w-80 sm:w-96 h-[500px]"
        }`}
      >
        <ChatHeader 
          isMinimized={isMinimized} 
          setIsMinimized={setIsMinimized} 
          setIsOpen={setIsOpen} 
        />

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

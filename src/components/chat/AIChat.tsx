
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
    isDialogOpen,
    isFeatureDialogOpen,
    isMobile,
    pendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    executeAction,
    handleSendMessage,
    handleKeyPress,
    scrollAreaRef
  } = useAIChat();
  
  // Track location changes and minimize chat when not in a dialog
  const location = useLocation();
  useEffect(() => {
    if (!isDialogOpen) {
      setIsMinimized(true);
    }
  }, [location.pathname, setIsMinimized, isDialogOpen]);

  // Determine position and size based on dialog presence
  const getChatContainerStyle = (): CSSProperties => {
    // Base styles for both modes
    const baseStyles: CSSProperties = {
      maxHeight: isMinimized ? '50px' : isFeatureDialogOpen ? '120px' : '350px',
      transition: 'all 0.3s ease-in-out',
      zIndex: 50,
    };
    
    if (isDialogOpen) {
      if (isMobile) {
        // Mobile: position at the bottom with limited height
        return {
          ...baseStyles,
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 48px)',
          maxWidth: '400px',
          borderRadius: '0.75rem',
          boxShadow: '0 0 10px rgba(0, 0, 255, 0.3)',
          maxHeight: isFeatureDialogOpen ? '120px' : '150px' // Smaller for feature dialogs
        };
      } else {
        // Desktop: position to the side with limited height
        return {
          ...baseStyles,
          position: 'fixed',
          top: '80px',
          right: '20px',
          width: '320px',
          borderRadius: '0.75rem',
          boxShadow: '0 0 10px rgba(0, 0, 255, 0.3)',
          maxHeight: isFeatureDialogOpen ? '120px' : '200px' // Smaller for feature dialogs
        };
      }
    }
    
    // Default positioning (no dialog open)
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

  // Determine additional classes based on dialog state
  const getContainerClasses = () => {
    let classes = 'shadow-lg overflow-hidden bg-background border border-primary/20 py-0 px-0 my-0';
    
    if (isDialogOpen) {
      classes += ' dialog-mode';
      
      if (isFeatureDialogOpen) {
        classes += ' feature-dialog-mode';
      }
      
      // Add class for side positioning on desktop
      if (!isMobile) {
        classes += ' dialog-mode-side';
      }
    }
    
    return classes;
  };

  return (
    <>
      <div 
        style={getChatContainerStyle()}
        className={getContainerClasses()}
      >
        <ChatHeader isMinimized={isMinimized} setIsMinimized={setIsMinimized} setIsOpen={setIsOpen} />

        {/* Always show chat contents when dialog is open, otherwise respect minimized state */}
        {(!isMinimized || isDialogOpen) && (
          <>
            <ChatMessages 
              messages={messages} 
              isLoading={isLoading} 
              scrollAreaRef={scrollAreaRef}
              isCompact={isFeatureDialogOpen}
            />
            <ChatInput 
              inputValue={inputValue} 
              setInputValue={setInputValue} 
              handleSendMessage={handleSendMessage} 
              handleKeyPress={handleKeyPress} 
              isLoading={isLoading} 
              isCompact={isFeatureDialogOpen}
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

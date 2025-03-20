
import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "@/services/ai";

/**
 * Hook to manage the AI chat UI state
 */
export const useAIChatState = () => {
  const [isOpen, setIsOpen] = useState(true); // Changed default to true to keep chat always visible
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  // Check if a dialog is open and expand chat if needed
  useEffect(() => {
    const checkForDialogsAndExpand = () => {
      const dialogOverlay = document.querySelector('[data-radix-dialog-overlay]');
      const dialogContent = document.querySelector('[data-radix-dialog-content]');
      
      if (dialogOverlay && dialogContent) {
        // If a dialog is open, make sure chat is not minimized for better UX
        setIsMinimized(false);
      }
    };
    
    // Run the check periodically when the component is mounted
    const intervalId = setInterval(checkForDialogsAndExpand, 500);
    
    return () => clearInterval(intervalId);
  }, []);

  return {
    isOpen,
    setIsOpen,
    isMinimized,
    setIsMinimized,
    messages,
    setMessages,
    inputValue,
    setInputValue,
    isLoading,
    setIsLoading,
    scrollAreaRef
  };
};

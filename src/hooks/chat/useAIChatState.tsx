
import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "@/services/ai";
import { useIsMobile } from "@/hooks/use-mobile";
import { globalEvents } from "@/lib/events";

/**
 * Hook to manage the AI chat UI state
 */
export const useAIChatState = () => {
  const [isOpen, setIsOpen] = useState(true); // Changed default to true to keep chat always visible
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFeatureDialogOpen, setIsFeatureDialogOpen] = useState(false);
  const isMobile = useIsMobile();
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

  // Listen for the expandAlfred event
  useEffect(() => {
    const unsubscribe = globalEvents.on('expandAlfred', () => {
      setIsMinimized(false);
    });
    
    return unsubscribe;
  }, []);

  // Check if a dialog is open and expand chat if needed
  useEffect(() => {
    const checkForDialogsAndExpand = () => {
      const dialogOverlay = document.querySelector('[data-radix-dialog-content]');
      const dialogContent = document.querySelector('[data-radix-dialog-content]');
      const dialogIsOpen = !!dialogOverlay && !!dialogContent;
      
      // Check if it's specifically a feature dialog from carousel
      const isFeatureDialog = dialogIsOpen && 
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Quick Trade') ||
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Crypto Trends') ||
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Staking') ||
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Lending') ||
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Insurance') ||
        document.querySelector('[data-radix-dialog-title]')?.textContent?.includes('Asset');
      
      if (dialogIsOpen !== isDialogOpen) {
        setIsDialogOpen(dialogIsOpen);
        
        // Auto-expand Alfred when a dialog opens
        if (dialogIsOpen) {
          setIsMinimized(false);
        }
      }
      
      // Set feature dialog flag separately
      if (isFeatureDialog !== isFeatureDialogOpen) {
        setIsFeatureDialogOpen(isFeatureDialog);
      }
    };
    
    // Run the check periodically when the component is mounted
    const intervalId = setInterval(checkForDialogsAndExpand, 300);
    
    return () => clearInterval(intervalId);
  }, [isDialogOpen, isFeatureDialogOpen]);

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
    isDialogOpen,
    isFeatureDialogOpen,
    isMobile,
    scrollAreaRef
  };
};

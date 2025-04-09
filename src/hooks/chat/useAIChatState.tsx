
import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "@/services/ai";

/**
 * Hook to manage the AI chat UI state
 */
export const useAIChatState = () => {
  const [isOpen, setIsOpen] = useState(true); // Always open by default
  const [isMinimized, setIsMinimized] = useState(true); // Start minimized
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

  // Initialize with welcome message only if there are no messages
  useEffect(() => {
    // Add initial welcome message if there are no messages and not already initialized
    if (messages.length === 0) {
      setMessages([{
        role: "assistant",
        content: "Olá! Sou o Alfred, seu assistente na WhAiLe. Como posso ajudar hoje? Posso executar operações de compra, venda, swap, staking, empréstimos ou fornecer informações sobre o mercado."
      }]);
    }
  }, []); // Removido messages.length da dependência para executar apenas uma vez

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

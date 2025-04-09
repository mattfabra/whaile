
import { useState, useRef } from "react";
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

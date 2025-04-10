
import { useState, useRef } from "react";
import { ChatMessage } from "@/services/ai";

/**
 * Hook para gerenciar o estado da UI do chat AI
 */
export const useAIChatState = () => {
  const [isOpen, setIsOpen] = useState(true); // Sempre aberto por padrão
  const [isMinimized, setIsMinimized] = useState(true); // Iniciar minimizado
  const [messages, setMessages] = useState<ChatMessage[]>([]); // Sem mensagens iniciais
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

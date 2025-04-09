
import { useState } from "react";
import { 
  sendMessageToAI, 
  ChatMessage, 
  parseActionFromResponse 
} from "@/services/ai";
import { useToast } from "@/hooks/use-toast";

/**
 * Hook to handle AI chat message sending and response processing
 */
export const useAIChatActions = (
  messages: ChatMessage[],
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>,
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>
) => {
  const [pendingAction, setPendingAction] = useState<{
    actionType: string | null;
    params: Record<string, string>;
  }>({ actionType: null, params: {} });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const { toast } = useToast();

  const handleSendMessage = async (inputValue: string) => {
    if (!inputValue.trim()) return;
    
    const userMessage: ChatMessage = {
      role: "user",
      content: inputValue,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    
    try {
      // Use Hugging Face service for AI responses
      const aiResponse = await sendMessageToAI([...messages, userMessage]);
      const { actionType, params } = parseActionFromResponse(aiResponse);
      
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: aiResponse }
      ]);
      
      if (actionType) {
        setPendingAction({ actionType, params });
        setShowConfirmDialog(true);
      }
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      toast({
        title: "Erro",
        description: "Houve um problema ao processar sua solicitação. Por favor, tente novamente.",
        variant: "destructive"
      });
      
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Desculpe, encontrei um erro. Por favor, tente novamente.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>, inputValue: string) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };

  return {
    pendingAction,
    setPendingAction,
    showConfirmDialog,
    setShowConfirmDialog,
    handleSendMessage,
    handleKeyPress
  };
};

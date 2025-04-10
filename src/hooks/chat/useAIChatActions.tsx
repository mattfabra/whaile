
import { useState } from "react";
import { ChatMessage, ChatRole } from "@/services/ai";
import { useToast } from "@/hooks/use-toast";
import { sendMessageToAI } from "@/services/ai";

/**
 * Hook para lidar com o envio de mensagens do chat AI e processamento de respostas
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
    
    // Add user message to chat
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    
    try {
      // Enviar mensagens para a API
      const allMessages = [...messages, userMessage];
      const response = await sendMessageToAI(allMessages);
      
      // Log para debug
      console.log("Resposta da API:", response);
      
      // Analisar resposta para verificar se contém uma ação
      if (response.includes("[ACTION:")) {
        // Extrair informações da ação
        const actionMatch = response.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
        
        if (actionMatch) {
          const actionType = actionMatch[1];
          const paramsText = actionMatch[2].trim();
          
          // Converter parâmetros para um objeto
          const params: Record<string, string> = {};
          paramsText.split(' ').forEach(param => {
            const [key, value] = param.split('=');
            if (key && value) {
              params[key] = value;
            }
          });
          
          // Configurar ação pendente
          setPendingAction({
            actionType,
            params
          });

          // Limpar a tag de ação da resposta
          const cleanResponse = response.replace(/\[ACTION:[^\]]+\].*?($|\[ACTION:)/, '').trim();
          const assistantMessage: ChatMessage = { 
            role: "assistant" as ChatRole, 
            content: cleanResponse || response 
          };
          
          // Adicionar a mensagem do assistente ao chat
          setMessages((prev) => [...prev, assistantMessage]);
          
          // Se a resposta inclui "Processando sua solicitação...", então mostrar o diálogo de confirmação
          if (cleanResponse.includes("Processando sua solicitação")) {
            console.log("Mostrando diálogo de confirmação para a ação:", actionType);
            setShowConfirmDialog(true);
          }
        } else {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: response } as ChatMessage
          ]);
        }
      } else {
        // Resposta normal sem ação
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: response } as ChatMessage
        ]);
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
        } as ChatMessage,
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

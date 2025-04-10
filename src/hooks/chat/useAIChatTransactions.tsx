
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";
import { ChatMessage } from "@/services/ai";
import { executeAction } from "./actions";
import { PendingAction } from "@/services/ai/types";

export const useAIChatTransactions = (
  pendingAction: PendingAction,
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) => {
  const wallet = useWallet();
  const { toast } = useToast();

  const handleExecuteAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      const executionContext = {
        setMessages,
        toast,
        formattedTime
      };
      
      const result = executeAction(actionType, params, wallet, executionContext);
      
      // Show toast notification
      if (result.success) {
        toast({
          title: `${actionType.replace("_", " ")} bem-sucedido`,
          description: `Sua transação de ${actionType.toLowerCase().replace("_", " ")} foi concluída.`,
        });
      } else {
        toast({
          title: `${actionType.replace("_", " ")} falhou`,
          description: result.errorMessage || "Erro desconhecido",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Erro ao executar ação:", error);
      
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "Desculpe, ocorreu um erro ao processar sua transação. Por favor, tente novamente."
        }
      ]);
      
      toast({
        title: "Erro na transação",
        description: "Falha ao processar sua solicitação. Por favor, tente novamente.",
        variant: "destructive"
      });
    }
  };

  return {
    executeAction: handleExecuteAction
  };
};

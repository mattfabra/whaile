
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";
import { ChatMessage, ActionParams } from "@/services/ai";
import { executeAction } from "./actions";
import { useEffect, useCallback } from "react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

export const useAIChatTransactions = (
  pendingAction: ActionParams,
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) => {
  const wallet = useWallet();
  const { toast } = useToast();
  const { refreshPrices } = useCryptoPrices();

  // Force refresh portfolio data after any transaction
  const forcePortfolioRefresh = useCallback(() => {
    // Clear chart caches to force refresh
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Refresh crypto prices to ensure latest values
    refreshPrices();
    
    // Dispatch a custom event that other components can listen for
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(refreshEvent);
  }, [refreshPrices]);

  const handleExecuteAction = useCallback(async () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      const executionContext = {
        setMessages,
        toast,
        formattedTime,
        refreshPortfolio: forcePortfolioRefresh
      };
      
      const result = await executeAction(actionType, params, wallet, executionContext);
      
      // Show toast notification
      if (result.success) {
        toast({
          title: `${actionType.replace("_", " ")} bem-sucedido`,
          description: `Sua transação de ${actionType.toLowerCase().replace("_", " ")} foi concluída.`,
        });
        
        // Force immediate portfolio refresh
        forcePortfolioRefresh();
        
        // Add a SINGLE transaction confirmation message - with action details
        setMessages(prev => [
          ...prev,
          {
            role: "assistant",
            content: `✅ Ação concluída: ${actionType}\n${result.message}`
          }
        ]);
      } else {
        toast({
          title: `${actionType.replace("_", " ")} falhou`,
          description: result.errorMessage || "Erro desconhecido",
          variant: "destructive"
        });
        
        // Add error message
        setMessages(prev => [
          ...prev,
          {
            role: "assistant",
            content: `❌ Ação falhou: ${result.errorMessage || "Erro desconhecido"}`
          }
        ]);
      }
    } catch (error) {
      console.error("Erro ao executar ação:", error);
      
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "❌ Ação falhou: Ocorreu um erro ao processar sua transação. Por favor, tente novamente."
        }
      ]);
      
      toast({
        title: "Erro na transação",
        description: "Falha ao processar sua solicitação. Por favor, tente novamente.",
        variant: "destructive"
      });
    }
  }, [pendingAction, setMessages, toast, wallet, forcePortfolioRefresh]);

  // Add a portfolio refresh listener
  useEffect(() => {
    // Listen for manual refreshes from other parts of the app
    const handleExternalRefresh = () => {
      // Only refresh if needed (prevent infinite loops)
      setTimeout(forcePortfolioRefresh, 100);
    };
    
    window.addEventListener('refresh-portfolio', handleExternalRefresh);
    
    return () => {
      window.removeEventListener('refresh-portfolio', handleExternalRefresh);
    };
  }, [forcePortfolioRefresh]);

  return {
    executeAction: handleExecuteAction
  };
};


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
    console.log("🚀 Forcing complete portfolio and Alfred refresh...");
    
    // Clear chart caches to force refresh
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Refresh crypto prices to ensure latest values
    refreshPrices();
    
    // Dispatch multiple events to ensure all systems update
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { 
        timestamp: Date.now(),
        source: 'transaction-completion'
      } 
    });
    window.dispatchEvent(refreshEvent);
    
    // CRITICAL: Dispatch Alfred-specific update event
    const alfredEvent = new CustomEvent('alfred-wallet-updated', {
      detail: {
        timestamp: Date.now(),
        trigger: 'post-transaction'
      }
    });
    window.dispatchEvent(alfredEvent);
    
    console.log("✅ All refresh events dispatched for Alfred");
  }, [refreshPrices]);

  const handleExecuteAction = useCallback(async () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      console.log("🎯 Alfred: Executing action:", actionType, params);
      console.log("💼 Alfred: Wallet before transaction:", {
        balance: wallet.balance,
        assets: wallet.assets.map(a => `${a.symbol}: ${a.amount}`)
      });
      
      const executionContext = {
        setMessages,
        toast,
        formattedTime,
        refreshPortfolio: forcePortfolioRefresh
      };
      
      const result = await executeAction(actionType, params, wallet, executionContext);
      
      // Show toast notification
      if (result.success) {
        console.log("✅ Alfred: Transaction successful, forcing refresh...");
        
        toast({
          title: `${actionType.replace("_", " ")} bem-sucedido`,
          description: `Sua transação de ${actionType.toLowerCase().replace("_", " ")} foi concluída.`,
        });
        
        // CRITICAL: Force immediate portfolio refresh BEFORE adding success message
        forcePortfolioRefresh();
        
        // Add slight delay to ensure wallet state updates before Alfred processes
        setTimeout(() => {
          setMessages(prev => [
            ...prev,
            {
              role: "assistant",
              content: `✅ Transação concluída com sucesso!\n\n${result.message}\n\nSua carteira foi atualizada. Posso ajudar com mais alguma coisa?`
            }
          ]);
          
          console.log("💼 Alfred: Wallet after transaction:", {
            balance: wallet.balance,
            assets: wallet.assets.map(a => `${a.symbol}: ${a.amount}`)
          });
        }, 200);
        
      } else {
        console.log("❌ Alfred: Transaction failed:", result.errorMessage);
        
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
            content: `❌ Ops! A transação falhou: ${result.errorMessage || "Erro desconhecido"}\n\nTente novamente ou me peça ajuda com outro comando.`
          }
        ]);
      }
    } catch (error) {
      console.error("💥 Alfred: Error executing action:", error);
      
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "❌ Ops! Tive um problema ao processar sua transação. Pode tentar novamente? 🤖"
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
      console.log("🔄 Alfred: External refresh triggered");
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

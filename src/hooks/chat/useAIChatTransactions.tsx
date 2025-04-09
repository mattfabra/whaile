
import { useState } from "react";
import { ChatMessage } from "@/services/ai";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

export interface PendingAction {
  actionType: string | null;
  params: Record<string, string>;
}

export const useAIChatTransactions = (
  pendingAction: PendingAction,
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
) => {
  const {
    buyAsset,
    sellAsset,
    createStakingPosition,
    withdrawStaking,
    createLendingPosition,
    withdrawLending,
    createBorrowingPosition,
    repayBorrowing,
    stakingPositions,
    assets
  } = useWallet();
  
  const { toast } = useToast();

  const executeAction = () => {
    const { actionType, params } = pendingAction;
    
    if (!actionType) return;
    
    try {
      let success = true;
      let errorMessage = "";
      const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " UTC";
      
      switch (actionType) {
        case "BUY":
          if (params.symbol && (params.amount || params.usingAmount)) {
            try {
              const amount = Number(params.amount || 0);
              const usingAmount = Number(params.usingAmount || 0);
              
              buyAsset(
                params.symbol,
                params.symbol, // Using symbol as name
                amount,
                usingAmount
              );
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const buyConfirmation = success
              ? `✅ Ação concluída: Compra\n- Ativo: ${params.amount || "~"} ${params.symbol}\n- Usando: ${params.usingAmount || "~"} ${params.usingSymbol || "USDT"}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: buyConfirmation }]);
          }
          break;
          
        case "SELL":
          if (params.symbol && params.amount) {
            try {
              const price = 0; // Default price
              sellAsset(params.symbol, Number(params.amount), price);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const sellConfirmation = success
              ? `✅ Ação concluída: Venda\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: sellConfirmation }]);
          }
          break;
          
        case "SWAP":
          if (params.fromSymbol && params.fromAmount && params.toSymbol) {
            try {
              // First sell the selected crypto
              const fromAmount = Number(params.fromAmount);
              const fromPrice = 1000; // Example price
              
              sellAsset(params.fromSymbol, fromAmount, fromPrice);
              
              // Then buy the target crypto with equivalent value
              const valueToSwap = fromAmount * fromPrice;
              const toPrice = 100; // Example price
              const toAmount = valueToSwap / toPrice;
              
              buyAsset(params.toSymbol, params.toSymbol, toAmount, valueToSwap);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const swapConfirmation = success
              ? `✅ Ação concluída: Swap\n- De: ${params.fromAmount} ${params.fromSymbol}\n- Para: ${params.toSymbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: swapConfirmation }]);
          }
          break;
          
        case "STAKE":
          if (params.symbol && params.amount) {
            try {
              const apy = params.apy ? Number(params.apy) : 5; // Default APY is 5%
              createStakingPosition(params.symbol, Number(params.amount), apy);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const stakeConfirmation = success
              ? `✅ Ação concluída: Stake\n- Ativo: ${params.amount} ${params.symbol}\n- APY: ${params.apy || "5"}%\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: stakeConfirmation }]);
          }
          break;
          
        case "WITHDRAW_STAKE":
          // Find the staking position by symbol
          if (params.symbol) {
            // Find staking position by symbol
            const position = stakingPositions.find(pos => pos.asset === params.symbol);
            if (position) {
              try {
                withdrawStaking(position.id, Number(params.amount));
              } catch (e) {
                success = false;
                errorMessage = e instanceof Error ? e.message : 'Transação falhou';
              }
              
              const withdrawStakeConfirmation = success
                ? `✅ Ação concluída: Retirada de Stake\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
                : `❌ Ação falhou: ${errorMessage}`;
              
              setMessages(prev => [...prev, { role: "assistant", content: withdrawStakeConfirmation }]);
            } else {
              success = false;
              errorMessage = `Nenhuma posição de staking encontrada para ${params.symbol}`;
              
              setMessages(prev => [...prev, { 
                role: "assistant", 
                content: `❌ Ação falhou: ${errorMessage}` 
              }]);
            }
          }
          break;
          
        case "LEND":
          if (params.symbol && params.amount) {
            try {
              const apy = 3; // Example APY
              createLendingPosition(params.symbol, Number(params.amount), apy);
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const lendConfirmation = success
              ? `✅ Ação concluída: Lending\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: lendConfirmation }]);
          }
          break;
          
        case "WITHDRAW_LENDING":
          if (params.symbol && params.amount) {
            try {
              withdrawLending(params.symbol, Number(params.amount));
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const withdrawLendingConfirmation = success
              ? `✅ Ação concluída: Retirada de Lending\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: withdrawLendingConfirmation }]);
          }
          break;
          
        case "BORROW":
          if (params.symbol && params.amount && params.collateralSymbol && params.collateralAmount) {
            try {
              const apr = 7; // Example APR
              createBorrowingPosition(
                params.symbol, 
                Number(params.amount),
                apr,
                params.collateralSymbol,
                Number(params.collateralAmount)
              );
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const borrowConfirmation = success
              ? `✅ Ação concluída: Empréstimo\n- Ativo: ${params.amount} ${params.symbol}\n- Colateral: ${params.collateralAmount} ${params.collateralSymbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: borrowConfirmation }]);
          }
          break;
          
        case "REPAY_BORROWING":
          if (params.symbol && params.amount) {
            try {
              repayBorrowing(params.symbol, Number(params.amount));
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const repayConfirmation = success
              ? `✅ Ação concluída: Pagamento\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: repayConfirmation }]);
          }
          break;
          
        case "TRANSFER":
          if (params.symbol && params.amount && params.toAddress && params.network) {
            try {
              // Check if asset exists and has sufficient balance
              const asset = assets.find(a => a.symbol.toUpperCase() === params.symbol.toUpperCase());
              if (!asset) {
                throw new Error(`Você não possui ${params.symbol}`);
              }
              
              if (asset.amount < Number(params.amount)) {
                throw new Error(`Saldo insuficiente de ${params.symbol}`);
              }
              
              // Simulate transfer - in a real app, this would connect to a blockchain
              // and perform the actual transfer
              const newAmount = asset.amount - Number(params.amount);
              asset.amount = newAmount;
              
              // In a real application, you would use a blockchain library like ethers.js
              // to perform the actual transfer
            } catch (e) {
              success = false;
              errorMessage = e instanceof Error ? e.message : 'Transação falhou';
            }
            
            const transferConfirmation = success
              ? `✅ Ação concluída: Transferência\n- Enviado: ${params.amount} ${params.symbol}\n- Para: ${params.toAddress}\n- Rede: ${params.network}\n- Hora: ${formattedTime}`
              : `❌ Ação falhou: ${errorMessage}`;
            
            setMessages(prev => [...prev, { role: "assistant", content: transferConfirmation }]);
          }
          break;
          
        default:
          setMessages(prev => [...prev, {
            role: "assistant",
            content: "Ação desconhecida solicitada"
          }]);
      }
      
      // Show toast notification
      if (success) {
        toast({
          title: `${actionType.replace("_", " ")} bem-sucedido`,
          description: `Sua transação de ${actionType.toLowerCase().replace("_", " ")} foi concluída.`,
        });
      } else {
        toast({
          title: `${actionType.replace("_", " ")} falhou`,
          description: errorMessage,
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
    executeAction
  };
};

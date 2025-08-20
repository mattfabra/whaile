import { useState, useCallback } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useBorrowing } from '@/hooks/useBorrowing';
import { useWallet } from '@/contexts/WalletContext';
import { validateFinancialBalance } from '@/utils/financialValidation';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface TransactionConfirmation {
  action: string;
  details: Record<string, any>;
  onConfirm: () => void;
  onCancel: () => void;
}

// Create execution functions with actual integrations
const useTransactionExecutor = () => {
  const { executeTrade } = useTradeActions();
  const { stake } = useStaking();
  const { createLendingPosition } = useLending();
  const { createBorrowingPosition } = useBorrowing();
  const { assets } = useWallet();

  const executeSwap = async (command: any, addMessage: (message: any) => void) => {
    try {
      console.log("Executing swap:", command);
      
      // Validar saldo antes do swap
      const fromToken = command.fromToken || command.fromTokenName;
      const userAsset = assets.find(asset => asset.symbol === fromToken);
      
      if (!userAsset) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Você não possui ${fromToken} em sua carteira.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'swap_validation');
      if (!validation.isValid) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Disponível: ${validation.details.available} ${fromToken}, Necessário: ${validation.details.required} ${fromToken}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const tradeDetails = {
        type: 'SWAP' as const,
        fromCrypto: command.fromToken || command.fromTokenName,
        toCrypto: command.toToken || command.toTokenName,
        fromAmount: command.amount,
        toAmount: 0,
        price: 0,
        fromCryptoName: command.fromTokenName,
        toCryptoName: command.toTokenName,
        fee: 0.003,
        availableBalance: userAsset.amount
      };
      
      const result = await executeTrade(tradeDetails);
      
      if (result.success) {
        const successMessage = {
          id: Date.now().toString(),
          text: `✅ Swap executado com sucesso!\n\n📊 **Detalhes da operação:**\n• Valor: ${command.amount} ${command.fromToken || command.fromTokenName}\n• Convertido para: ${command.toToken || command.toTokenName}\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Confirmado`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(successMessage);
      } else {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Erro no swap: ${result.message}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
      }
    } catch (error) {
      console.error("Swap execution error:", error);
      const errorMessage = {
        id: Date.now().toString(),
        text: `❌ Erro inesperado durante o swap. Tente novamente.`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(errorMessage);
    }
  };

  const executeStaking = async (command: any, addMessage: (message: any) => void) => {
    try {
      console.log("Executing staking:", command);
      
      // Validar saldo antes do staking
      const userAsset = assets.find(asset => asset.symbol === command.token);
      
      if (!userAsset) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Você não possui ${command.token} em sua carteira.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'staking_validation');
      if (!validation.isValid) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Disponível: ${validation.details.available} ${command.token}, Necessário: ${validation.details.required} ${command.token}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      await stake(command.token, command.amount, command.apy || 12);
      
      const successMessage = {
        id: Date.now().toString(),
        text: `✅ Staking iniciado com sucesso!\n\n📊 **Detalhes da operação:**\n• Token: ${command.token}\n• Quantidade: ${command.amount}\n• Período: ${command.period || 'Flexível'}\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Ativo`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(successMessage);
    } catch (error) {
      console.error("Staking execution error:", error);
      const errorMessage = {
        id: Date.now().toString(),
        text: `❌ Erro no staking: ${error.message || 'Erro desconhecido'}`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(errorMessage);
    }
  };

  const executeLending = async (command: any, addMessage: (message: any) => void) => {
    try {
      console.log("Executing lending:", command);
      
      // Validar saldo antes do empréstimo
      const userAsset = assets.find(asset => asset.symbol === command.token);
      
      if (!userAsset) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Você não possui ${command.token} em sua carteira.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'lending_validation');
      if (!validation.isValid) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Disponível: ${validation.details.available} ${command.token}, Necessário: ${validation.details.required} ${command.token}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      await createLendingPosition(command.token, command.amount, command.apy || 8);
      
      const successMessage = {
        id: Date.now().toString(),
        text: `✅ Empréstimo criado com sucesso!\n\n📊 **Detalhes da operação:**\n• Token emprestado: ${command.token}\n• Quantidade: ${command.amount}\n• APY: ${command.apy || 8}%\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Ativo`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(successMessage);
    } catch (error) {
      console.error("Lending execution error:", error);
      const errorMessage = {
        id: Date.now().toString(),
        text: `❌ Erro no empréstimo: ${error.message || 'Erro desconhecido'}`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(errorMessage);
    }
  };

  const executeBorrowing = async (command: any, addMessage: (message: any) => void) => {
    try {
      console.log("Executing borrowing:", command);
      
      // Validar se tem o colateral necessário
      const collateralAsset = command.collateral || 'ETH';
      const collateralAmount = command.collateralAmount || command.amount * 1.5;
      const userCollateral = assets.find(asset => asset.symbol === collateralAsset);
      
      if (!userCollateral) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Você não possui ${collateralAsset} para usar como garantia.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const validation = validateFinancialBalance(userCollateral.amount, collateralAmount, 'borrowing_validation');
      if (!validation.isValid) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Garantia insuficiente para realizar esta operação. Disponível: ${validation.details.available} ${collateralAsset}, Necessário: ${validation.details.required} ${collateralAsset}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      await createBorrowingPosition(
        command.token, 
        command.amount, 
        command.apr || 10,
        collateralAsset,
        collateralAmount
      );
      
      const successMessage = {
        id: Date.now().toString(),
        text: `✅ Empréstimo realizado com sucesso!\n\n📊 **Detalhes da operação:**\n• Token emprestado: ${command.token}\n• Quantidade: ${command.amount}\n• Garantia: ${command.collateral || 'ETH'}\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Ativo`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(successMessage);
    } catch (error) {
      console.error("Borrowing execution error:", error);
      const errorMessage = {
        id: Date.now().toString(),
        text: `❌ Erro no empréstimo: ${error.message || 'Erro desconhecido'}`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(errorMessage);
    }
  };

  return { executeSwap, executeStaking, executeLending, executeBorrowing };
};

export const useAlfredChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Olá! Sou o Alfred AI, seu assistente da WhAiLe. Como posso ajudá-lo hoje?',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  // Helper function to create transaction confirmation from parsed command
  const createTransactionConfirmation = (command: any): TransactionConfirmation => {
    // Create a fresh copy of the command to avoid closure issues
    const freshCommand = { ...command };
    
    return {
      action: getActionDescription(freshCommand),
      details: freshCommand,
      onConfirm: async () => {
        console.log("Transaction confirmed:", freshCommand);
        
        // Clear confirmation immediately to reset state
        setPendingConfirmation(null);
        
        // Execute the transaction based on action type with fresh data
        if (freshCommand.action === 'swap') {
          await executeSwap(freshCommand, addMessage);
        } else if (freshCommand.action === 'staking') {
          await executeStaking(freshCommand, addMessage);
        } else if (freshCommand.action === 'lending') {
          await executeLending(freshCommand, addMessage);
        } else if (freshCommand.action === 'borrowing') {
          await executeBorrowing(freshCommand, addMessage);
        }
      },
      onCancel: () => {
        console.log("Transaction cancelled");
        
        // Clear confirmation state
        setPendingConfirmation(null);
        
        const cancelMessage: Message = {
          id: Date.now().toString(),
          text: 'Operação cancelada pelo usuário.',
          isUser: false,
          timestamp: new Date()
        };
        addMessage(cancelMessage);
      }
    };
  };

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await queryAlfred(text.trim());
      
      if (response.reply) {
        // Check if response contains a JSON command (might be wrapped in text)
        let parsedCommand = null;
        
        try {
          // First try: direct JSON parse
          parsedCommand = JSON.parse(response.reply);
        } catch (parseError) {
          // Second try: extract JSON from text using regex
          const jsonMatch = response.reply.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              parsedCommand = JSON.parse(jsonMatch[0]);
            } catch (innerParseError) {
              console.log("Failed to parse extracted JSON:", innerParseError);
            }
          }
        }
        
        // Check if we have a valid command with action
        if (parsedCommand && parsedCommand.action) {
          console.log("Detected command:", parsedCommand);
          
          // Create confirmation dialog
          const confirmation = createTransactionConfirmation(parsedCommand);
          setPendingConfirmation(confirmation);
          
          // Add a confirmation message to chat (not the JSON)
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `Entendi! Você quer fazer ${getActionDescription(parsedCommand)}. Clique em confirmar para prosseguir.`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
        } else {
          // It's a regular text response - display as normal
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: response.reply,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
        }
      } else if (response.error) {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: `Erro: ${response.error}`,
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Erro ao comunicar com Alfred:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Desculpe, ocorreu um erro. Tente novamente em alguns momentos.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [executeSwap, executeStaking, executeLending, executeBorrowing, addMessage]);

  const toggleMinimized = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  const clearConfirmation = useCallback(() => {
    console.log("Clearing confirmation state");
    setPendingConfirmation(null);
  }, []);

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
  };
};

// Helper function to get action description in Portuguese
function getActionDescription(command: any): string {
  switch (command.action) {
    case 'swap':
      return `um swap de ${command.amount} ${command.fromToken} para ${command.toToken}`;
    case 'staking':
      return `staking de ${command.amount} ${command.token}${command.period ? ` por ${command.period}` : ''}`;
    case 'lending':
      return `empréstimo de ${command.amount} ${command.token}`;
    case 'borrowing':
      return `empréstimo de ${command.amount} ${command.token} usando ${command.collateral} como garantia`;
    default:
      return command.action;
  }
}
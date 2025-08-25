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

interface OperationContext {
  action: string;
  slots: Record<string, any>;
  missingSlots: string[];
  isComplete: boolean;
}

// Create execution functions with actual integrations
const useTransactionExecutor = () => {
  const { executeTrade } = useTradeActions();
  const { stake } = useStaking();
  const { createLendingPosition } = useLending();
  const { createBorrowingPosition } = useBorrowing();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();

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
      
      // Dispatch event for real-time updates
      window.dispatchEvent(new CustomEvent('lending-position-updated'));
      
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
      
      // Dispatch event for real-time updates
      window.dispatchEvent(new CustomEvent('borrowing-position-updated'));
      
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
  const [operationContext, setOperationContext] = useState<OperationContext | null>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();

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

  // Helper functions for operation context management
  const detectOperation = (text: string): string | null => {
    const lowerText = text.toLowerCase();
    
    // Swap operations
    if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter')) {
      return 'swap';
    }
    
    // Staking operations
    if (lowerText.includes('staking') || lowerText.includes('stake') || lowerText.includes('travar') || lowerText.includes('alocar')) {
      return 'staking';
    }
    
    // Lending operations
    if (lowerText.includes('emprestar') || lowerText.includes('fornecer liquidez') || lowerText.includes('depositar para render')) {
      return 'lending';
    }
    
    // Borrowing operations
    if (lowerText.includes('tomar emprestado') || lowerText.includes('pegar emprestado') || lowerText.includes('alavancar') || lowerText.includes('solicitar empréstimo')) {
      return 'borrowing';
    }
    
    // Insurance operations
    if (lowerText.includes('seguro') || lowerText.includes('proteção') || lowerText.includes('cobertura') || lowerText.includes('pool de seguro')) {
      return 'insurance';
    }
    
    return null;
  };

  const isContextualResponse = (text: string): boolean => {
    if (!operationContext) return false;
    
    const lowerText = text.toLowerCase().trim();
    
    // Check if it's a simple token response or number
    const isSimpleToken = /^[a-z]{2,10}$/i.test(text.trim());
    const isSimpleNumber = /^\d+(\.\d+)?(\s*(dias?|day|hours?|hora))?$/i.test(text.trim());
    const isCancel = lowerText === 'cancelar' || lowerText === 'parar' || lowerText === 'cancel';
    
    return isSimpleToken || isSimpleNumber || isCancel;
  };

  const processContextualResponse = (text: string): string => {
    if (!operationContext) return text;
    
    const lowerText = text.toLowerCase().trim();
    
    // Handle cancellation
    if (lowerText === 'cancelar' || lowerText === 'parar' || lowerText === 'cancel') {
      setOperationContext(null);
      return 'OPERATION_CANCELLED';
    }
    
    // Process response based on missing slots
    if (operationContext.missingSlots.length > 0) {
      const currentSlot = operationContext.missingSlots[0];
      const newSlots = { ...operationContext.slots };
      
      // Fill the current missing slot
      if (currentSlot === 'toToken' && /^[a-z]{2,10}$/i.test(text.trim())) {
        newSlots.toToken = text.trim().toUpperCase();
      } else if (currentSlot === 'period' && /^\d+/.test(text.trim())) {
        newSlots.period = text.trim();
      } else if (currentSlot === 'collateral' && /^[a-z]{2,10}$/i.test(text.trim())) {
        newSlots.collateral = text.trim().toUpperCase();
      } else {
        // Generic slot filling
        newSlots[currentSlot] = text.trim();
      }
      
      // Update context with new slot
      const updatedMissingSlots = operationContext.missingSlots.slice(1);
      const updatedContext = {
        ...operationContext,
        slots: newSlots,
        missingSlots: updatedMissingSlots,
        isComplete: updatedMissingSlots.length === 0
      };
      
      setOperationContext(updatedContext);
      
      // Generate contextual message based on operation and remaining slots
      if (updatedContext.isComplete) {
        return `COMPLETE_OPERATION:${JSON.stringify({
          action: updatedContext.action,
          ...updatedContext.slots
        })}`;
      } else {
        return `CONTINUE_OPERATION:${updatedMissingSlots[0]}`;
      }
    }
    
    return text;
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
      // Check if this is a contextual response to an ongoing operation
      if (isContextualResponse(text)) {
        const processedText = processContextualResponse(text);
        
        if (processedText === 'OPERATION_CANCELLED') {
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: 'Operação cancelada. Como posso ajudá-lo?',
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsLoading(false);
          return;
        }
        
        if (processedText.startsWith('COMPLETE_OPERATION:')) {
          const commandData = processedText.replace('COMPLETE_OPERATION:', '');
          const parsedCommand = JSON.parse(commandData);
          
          // Clear operation context
          setOperationContext(null);
          
          // Handle the completed operation
          if (parsedCommand.action !== 'borrowing' && parsedCommand.action !== 'insurance') {
            const confirmation = createTransactionConfirmation(parsedCommand);
            setPendingConfirmation(confirmation);
          }
          
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `Perfeito! Agora tenho todas as informações para ${getActionDescription(parsedCommand)}. ${parsedCommand.action === 'borrowing' ? 'Vou abrir o diálogo de confirmação para você.' : parsedCommand.action === 'insurance' ? 'Redirecionando para a página de seguros...' : 'Clique em confirmar para prosseguir.'}`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsLoading(false);
          return;
        }
        
        if (processedText.startsWith('CONTINUE_OPERATION:')) {
          const nextSlot = processedText.replace('CONTINUE_OPERATION:', '');
          let questionText = '';
          
          switch (nextSlot) {
            case 'toToken':
              questionText = 'Para qual moeda deseja trocar?';
              break;
            case 'period':
              questionText = 'Por quantos dias deseja manter em staking?';
              break;
            case 'collateral':
              questionText = 'Qual token deseja usar como colateral?';
              break;
            default:
              questionText = `Por favor, informe: ${nextSlot}`;
          }
          
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: questionText,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsLoading(false);
          return;
        }
      }

      // Detect if this is a new operation
      const detectedOperation = detectOperation(text);
      if (detectedOperation) {
        // Clear any existing operation context when starting a new one
        setOperationContext(null);
      }
      
      // Check for portfolio status queries - only if no operation context exists AND no operation detected
      const lowerText = text.trim().toLowerCase();
      if (!operationContext && !detectedOperation && isPortfolioStatusQuery(lowerText)) {
        const statusResponse = generatePortfolioStatusResponse(lowerText);
        const botMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: statusResponse,
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        setIsLoading(false);
        return;
      }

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
          
          // Check if operation is incomplete and needs more information
          const missingSlots = [];
          
          if (parsedCommand.action === 'swap') {
            if (!parsedCommand.fromToken) missingSlots.push('fromToken');
            if (!parsedCommand.toToken) missingSlots.push('toToken');
            if (!parsedCommand.amount) missingSlots.push('amount');
          } else if (parsedCommand.action === 'staking') {
            if (!parsedCommand.token) missingSlots.push('token');
            if (!parsedCommand.amount) missingSlots.push('amount');
            if (!parsedCommand.period) missingSlots.push('period');
          } else if (parsedCommand.action === 'lending') {
            if (!parsedCommand.token) missingSlots.push('token');
            if (!parsedCommand.amount) missingSlots.push('amount');
          } else if (parsedCommand.action === 'borrowing') {
            if (!parsedCommand.token) missingSlots.push('token');
            if (!parsedCommand.amount) missingSlots.push('amount');
            if (!parsedCommand.collateral) missingSlots.push('collateral');
          }
          
          if (missingSlots.length > 0) {
            // Set operation context for incomplete operations
            setOperationContext({
              action: parsedCommand.action,
              slots: parsedCommand,
              missingSlots,
              isComplete: false
            });
            
            // Ask for the first missing information
            let questionText = '';
            switch (missingSlots[0]) {
              case 'toToken':
                questionText = 'Para qual moeda deseja trocar?';
                break;
              case 'period':
                questionText = 'Por quantos dias deseja manter em staking?';
                break;
              case 'collateral':
                questionText = 'Qual token deseja usar como colateral?';
                break;
              default:
                questionText = `Por favor, informe: ${missingSlots[0]}`;
            }
            
            const botMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: questionText,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          } else {
            // Operation is complete
            // For borrowing and insurance actions, don't set pendingConfirmation - let AlfredChat handle them specially
            if (parsedCommand.action !== 'borrowing' && parsedCommand.action !== 'insurance') {
              // Create confirmation dialog only for non-borrowing/non-insurance actions
              const confirmation = createTransactionConfirmation(parsedCommand);
              setPendingConfirmation(confirmation);
            }
            
            // Add a confirmation message to chat (not the JSON)
            const botMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: `Entendi! Você quer fazer ${getActionDescription(parsedCommand)}. ${parsedCommand.action === 'borrowing' ? 'Vou abrir o diálogo de confirmação para você.' : parsedCommand.action === 'insurance' ? 'Redirecionando para a página de seguros...' : 'Clique em confirmar para prosseguir.'}`,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          }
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

  // Helper functions for portfolio status queries
  const isPortfolioStatusQuery = (text: string): boolean => {
    // If there's an active operation context, don't interpret as status query
    if (operationContext) {
      return false;
    }
    
    const lowerText = text.toLowerCase();
    
    // Only consider status queries if they have specific status markers
    const hasStatusMarker = lowerText.includes('como está') || 
                           lowerText.includes('meu') || 
                           lowerText.includes('minha') || 
                           lowerText.includes('minhas') || 
                           lowerText.includes('status') || 
                           lowerText.includes('posições') ||
                           lowerText.includes('histórico') ||
                           lowerText.includes('saldo de') ||
                           lowerText.includes('carteira');
    
    if (!hasStatusMarker) {
      return false;
    }
    
    // Combined with domain queries
    const hasDomain = lowerText.includes('portfólio') || lowerText.includes('portfolio') || 
                     lowerText.includes('staking') || lowerText.includes('stake') ||
                     lowerText.includes('empréstimo') || lowerText.includes('lending') ||
                     lowerText.includes('borrowing') || lowerText.includes('tomar emprestado') ||
                     lowerText.includes('ativos');
    
    return hasStatusMarker && hasDomain;
  };

  const generatePortfolioStatusResponse = (query: string): string => {
    const now = new Date();
    
    // Staking status
    if (query.includes('staking')) {
      if (stakingPositions.length === 0) {
        return "📊 **Status do Staking**\n\nVocê não possui posições de staking ativas no momento. Que tal começar a stakear para ganhar recompensas passivas?";
      }
      
      const totalStaked = stakingPositions.reduce((sum, pos) => sum + pos.amount, 0);
      const totalRewards = stakingPositions.reduce((sum, pos) => sum + pos.rewards, 0);
      const avgAPY = stakingPositions.reduce((sum, pos) => sum + pos.apy, 0) / stakingPositions.length;
      
      return `📊 **Status do Staking**\n\n• **Total em staking:** ${totalStaked.toFixed(4)} tokens\n• **Recompensas acumuladas:** ${totalRewards.toFixed(6)} tokens\n• **APY médio:** ${avgAPY.toFixed(1)}%\n• **Posições ativas:** ${stakingPositions.length}\n\nSuas posições estão rendendo automaticamente. Continue acumulando recompensas!`;
    }
    
    // Lending status
    if (query.includes('empréstimo') || query.includes('emprestimo')) {
      if (lendingPositions.length === 0 && borrowingPositions.length === 0) {
        return "📊 **Status de Empréstimos**\n\nVocê não possui empréstimos ativos (nem emprestando nem tomando emprestado). Explore as oportunidades de rendimento no mercado de empréstimos!";
      }
      
      let response = "📊 **Status de Empréstimos**\n\n";
      
      if (lendingPositions.length > 0) {
        const totalLent = lendingPositions.reduce((sum, pos) => sum + pos.amount, 0);
        const totalInterest = lendingPositions.reduce((sum, pos) => sum + pos.interest, 0);
        const avgAPY = lendingPositions.reduce((sum, pos) => sum + pos.apy, 0) / lendingPositions.length;
        
        response += `**💰 Emprestando (Lender):**\n• Total emprestado: ${totalLent.toFixed(2)} USDT\n• Rendimento acumulado: ${totalInterest.toFixed(6)} USDT\n• APY médio: ${avgAPY.toFixed(1)}%\n\n`;
      }
      
      if (borrowingPositions.length > 0) {
        const totalBorrowed = borrowingPositions.reduce((sum, pos) => sum + pos.amount, 0);
        const totalDebt = borrowingPositions.reduce((sum, pos) => sum + pos.amount + pos.interest, 0);
        const avgAPR = borrowingPositions.reduce((sum, pos) => sum + pos.apr, 0) / borrowingPositions.length;
        
        response += `**🏦 Tomando emprestado (Borrower):**\n• Total emprestado: ${totalBorrowed.toFixed(2)} USDT\n• Dívida atual: ${totalDebt.toFixed(2)} USDT\n• APR médio: ${avgAPR.toFixed(1)}%\n\n`;
        
        // Check for high-risk positions
        const riskyPositions = borrowingPositions.filter(pos => {
          const healthFactor = pos.collateral ? ((pos.collateral.value || pos.collateral.amount) / (pos.amount + pos.interest)) * 100 : 0;
          return healthFactor < 120;
        });
        
        if (riskyPositions.length > 0) {
          response += `⚠️ **Atenção:** ${riskyPositions.length} posição(ões) com health factor baixo. Considere adicionar mais colateral.`;
        }
      }
      
      return response;
    }
    
    // Portfolio overview
    if (query.includes('portfólio') || query.includes('portfolio')) {
      const totalAssets = assets.reduce((sum, asset) => sum + asset.value, 0);
      const totalStaked = stakingPositions.reduce((sum, pos) => sum + pos.amount, 0);
      const totalLent = lendingPositions.reduce((sum, pos) => sum + pos.amount, 0);
      const totalBorrowed = borrowingPositions.reduce((sum, pos) => sum + pos.amount, 0);
      
      // Find biggest position
      const biggestAsset = assets.reduce((max, asset) => 
        asset.value > max.value ? asset : max, assets[0] || { symbol: 'N/A', value: 0 });
      
      const biggestPercentage = totalAssets > 0 ? (biggestAsset.value / totalAssets * 100) : 0;
      
      return `📊 **Resumo do Portfólio**\n\n• **Valor total:** ${totalAssets.toFixed(2)} USDT\n• **Em staking:** ${totalStaked.toFixed(2)} USDT\n• **Emprestado:** ${totalLent.toFixed(2)} USDT\n• **Tomado emprestado:** ${totalBorrowed.toFixed(2)} USDT\n\n• **Maior posição:** ${biggestAsset.symbol} (${biggestPercentage.toFixed(1)}% da carteira)\n\n📈 Seu portfólio está diversificado e gerando rendimentos passivos através das estratégias DeFi.`;
    }
    
    // Generic status
    return "📊 **Status Geral**\n\nPara informações específicas, pergunte sobre:\n• 'Como está meu staking?'\n• 'Como está meu empréstimo?'\n• 'Como está meu portfólio?'\n\nEstou aqui para ajudar com relatórios detalhados!";
  };

  const toggleMinimized = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  const clearConfirmation = useCallback(() => {
    console.log("Clearing confirmation state");
    setPendingConfirmation(null);
  }, []);

  const clearOperationContext = useCallback(() => {
    setOperationContext(null);
  }, []);

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    operationContext,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    clearOperationContext,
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
    case 'insurance':
      return `seguro de ${command.amount} ${command.token} contra riscos de ${command.riskType || 'smart contract'}`;
    default:
      return command.action;
  }
}
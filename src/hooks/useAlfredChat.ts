import { useState, useCallback } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useBorrowing } from '@/hooks/useBorrowing';
import { useWallet } from '@/contexts/WalletContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { validateFinancialBalance } from '@/utils/financialValidation';
import { ASSET_RISK_FACTORS } from '@/services/crypto/ltvService';
import { parseIntentFromText, Intent } from '@/components/alfred/useIntentParser';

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

interface LoanIntent {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
  isOperation: boolean;
}

// Helper function to parse loan operations directly from text
const parseLoanIntent = (text: string): LoanIntent | null => {
  const lowerText = text.toLowerCase().trim();
  
  // Check if it's a status query first
  const isStatusQuery = lowerText.includes('meus empréstimos') ||
                       lowerText.includes('status de empréstimos') ||
                       lowerText.includes('quanto tenho emprestado') ||
                       lowerText.includes('empréstimos ativos') ||
                       lowerText.includes('posições de empréstimo') ||
                       (lowerText.includes('empréstimo') && (lowerText.includes('status') || lowerText.includes('situação')));
  
  // Check if it's a borrowing operation intent
  const isBorrowingOperation = lowerText.includes('tomar emprestado') || 
                             lowerText.includes('pegar emprestado') || 
                             lowerText.includes('pedir emprestado') || 
                             lowerText.includes('borrow') ||
                             lowerText.includes('solicitar empréstimo') ||
                             lowerText.includes('fazer empréstimo') ||
                             lowerText.includes('tomar um empréstimo') ||
                             lowerText.includes('preciso de empréstimo') ||
                             lowerText.includes('quero pegar') ||
                             lowerText.includes('quero tomar') ||
                             lowerText.includes('empréstimo') ||
                             (lowerText.includes('emprestar') && (lowerText.includes('de') || lowerText.includes('preciso')));
  
  // If it's a status query, return early with no parsing
  if (isStatusQuery && !isBorrowingOperation) return null;
  
  if (!isBorrowingOperation && !isStatusQuery) return null;

  // Detect token immediately when borrowing operation is mentioned
  const tokenMatch = text.match(/(?:tomar emprestado|pegar emprestado|quero pegar|quero tomar|borrow|empréstimo)\s+(?:de\s+)?(\d+(?:\.\d+)?)?\s*([A-Z]{2,10})/i);
  
  if (tokenMatch) {
    const [, amountStr, asset] = tokenMatch;
    const amount = amountStr ? parseFloat(amountStr) : 1;
    
    // Return intent only for complete operations (with amount specified)
    if (amount <= 0 || !amountStr) return null;
    
    const result: LoanIntent = {
      borrowAsset: asset.toUpperCase(),
      borrowAmount: amount,
      isOperation: true
    };

    // Check for collateral in the same text
    const collateralMatch = text.match(/(?:com|colateral|colocando)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})/i);
    if (collateralMatch) {
      const [, collateralAmountStr, collateralAsset] = collateralMatch;
      const collateralAmount = parseFloat(collateralAmountStr);
      if (!isNaN(collateralAmount) && collateralAmount > 0) {
        result.collateralAsset = collateralAsset.toUpperCase();
        result.collateralAmount = collateralAmount;
      }
    }

    return result;
  }

  return null;
};

// Helper function to convert loan intent to command object
const checkForLoanOperationCommand = (text: string): any | null => {
  const loanIntent = parseLoanIntent(text);
  
  if (!loanIntent || !loanIntent.isOperation || !loanIntent.borrowAmount) {
    return null;
  }

  return {
    action: 'borrowing',
    token: loanIntent.borrowAsset,
    amount: loanIntent.borrowAmount,
    collateral: loanIntent.collateralAsset || 'USDT', // Default collateral
    collateralAmount: loanIntent.collateralAmount,
    apr: 10 // Default APR
  };
};

// Create execution functions with actual integrations
const useTransactionExecutor = () => {
  const { executeTrade } = useTradeActions();
  const { stake } = useStaking();
  const { createLendingPosition } = useLending();
  const { createBorrowingPosition } = useBorrowing();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();
  const { prices } = useCryptoPrices();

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
      
      // Validação rigorosa do colateral usando cálculos corretos
      const collateralAsset = command.collateral || 'USDT';
      const collateralAmount = command.collateralAmount;
      
      if (!collateralAmount || collateralAmount <= 0) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Quantidade de colateral não especificada. Use o formato: "tomar 1 ETH emprestado com 3500 USDT"`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }
      
      const userCollateral = assets.find(asset => asset.symbol === collateralAsset);
      
      if (!userCollateral) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Você não possui ${collateralAsset} para usar como colateral.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }

      // Calcular colateral mínimo necessário usando os preços atuais
      const borrowPrice = prices.find(p => p.symbol === command.token)?.price || 0;
      const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
      
      if (borrowPrice <= 0 || collateralPrice <= 0) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Não foi possível obter preços atualizados. Tente novamente.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }

      const borrowValueUSD = command.amount * borrowPrice;
      const ltvRatio = ASSET_RISK_FACTORS[collateralAsset] || 0.5;
      const requiredCollateralValueUSD = (borrowValueUSD / ltvRatio) * 1.25; // 1.25x safety margin
      const requiredCollateralAmount = requiredCollateralValueUSD / collateralPrice;

      if (collateralAmount < requiredCollateralAmount) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Colateral insuficiente. Ajuste o valor para continuar.\nNecessário: ${requiredCollateralAmount.toFixed(4)} ${collateralAsset}\nFornecido: ${collateralAmount} ${collateralAsset}`,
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
          text: `❌ Saldo insuficiente. Disponível: ${validation.details.available} ${collateralAsset}, Necessário: ${validation.details.required} ${collateralAsset}`,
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
      text: 'Olá! Sou o Alfred AI, seu co-piloto financeiro 🚀\n\nPosso ajudá-lo com:\n• Swaps e trocas: "trocar 100 USDT para BTC"\n• Empréstimos: "tomar emprestado 1 ETH"\n• Staking: "fazer staking de 1000 USDT"\n• Consultar posições: "meus empréstimos"',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);
  const [conversationContext, setConversationContext] = useState<any>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();
  const { prices } = useCryptoPrices();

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
        
        try {
          switch (freshCommand.action) {
            case 'swap':
              await executeSwap(freshCommand, addMessage);
              break;
            case 'staking':
              await executeStaking(freshCommand, addMessage);
              break;
            case 'lending':
              await executeLending(freshCommand, addMessage);
              break;
            case 'borrowing':
              await executeBorrowing(freshCommand, addMessage);
              break;
            default:
              console.error("Unknown action:", freshCommand.action);
          }
        } catch (error) {
          console.error("Transaction execution error:", error);
          const errorMessage = {
            id: Date.now().toString(),
            text: `❌ Erro na execução da transação: ${error.message || 'Erro desconhecido'}`,
            isUser: false,
            timestamp: new Date()
          };
          addMessage(errorMessage);
        }
      },
      onCancel: () => {
        setPendingConfirmation(null);
        const cancelMessage = {
          id: Date.now().toString(),
          text: "Operação cancelada pelo usuário.",
          isUser: false,
          timestamp: new Date()
        };
        addMessage(cancelMessage);
      }
    };
  };

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;

    console.log("Sending message:", text);
    setIsLoading(true);
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser: true,
      timestamp: new Date(),
    };

    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);
    
    let response = '';

    try {
      // Parse loan intent from the message
      const loanIntent = parseLoanIntent(text);
      
      // Handle commands first
      const command = checkForLoanOperationCommand(text);
      if (command) {
        const confirmation = createTransactionConfirmation(command);
        setPendingConfirmation(confirmation);
        setIsLoading(false);
        return;
      }

      // Check if it's a portfolio status query
      const isStatusQuery = isPortfolioStatusQuery(text);
      if (isStatusQuery) {
        response = generatePortfolioStatusResponse(text);
      } else {
        // Handle sequential conversation for missing information
        if (conversationContext?.type === 'awaiting_collateral' && conversationContext?.loanIntent) {
          const collateralMatch = text.match(/(\d+(?:\.\d+)?)?\s*([A-Z]{2,10})/i);
          if (collateralMatch) {
            const [, amountStr, asset] = collateralMatch;
            const amount = amountStr ? parseFloat(amountStr) : null;
            const collateralAsset = asset.toUpperCase();
            
            // If amount not specified, provide the required amount
            if (!amount) {
              const loanIntent = conversationContext.loanIntent;
              const borrowPrice = prices.find(p => p.symbol === loanIntent.borrowAsset)?.price || 0;
              const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
              
              if (borrowPrice > 0 && collateralPrice > 0) {
                const borrowValueUSD = loanIntent.borrowAmount * borrowPrice;
                const ltvRatio = ASSET_RISK_FACTORS[collateralAsset] || 0.5;
                const requiredAmount = (borrowValueUSD / ltvRatio * 1.25) / collateralPrice;
                
                const command = {
                  action: 'borrowing',
                  token: loanIntent.borrowAsset,
                  amount: loanIntent.borrowAmount,
                  collateral: collateralAsset,
                  collateralAmount: requiredAmount,
                  apr: 10
                };
                
                const confirmation = createTransactionConfirmation(command);
                setPendingConfirmation(confirmation);
                setConversationContext(null);
                return;
              }
            } else {
              // User provided specific amount
              const command = {
                action: 'borrowing',
                token: conversationContext.loanIntent.borrowAsset,
                amount: conversationContext.loanIntent.borrowAmount,
                collateral: collateralAsset,
                collateralAmount: amount,
                apr: 10
              };
              
              const confirmation = createTransactionConfirmation(command);
              setPendingConfirmation(confirmation);
              setConversationContext(null);
              return;
            }
          }
        }

        // Use Alfred AI for general queries
        const intent = parseIntentFromText(text);
        
        if (intent) {
          setConversationContext(intent);
        }
        
        // Handle simple collateral responses (e.g., "3500 USDT", "0.05 BTC")
        const collateralMatch = text.match(/(\d+(?:\.\d+)?)\s+([A-Z]{2,10})/i);
        if (collateralMatch) {
          const [, amountStr, asset] = collateralMatch;
          const amount = parseFloat(amountStr);
          
          // Look for context in previous messages to understand what they're responding to
          const recentMessages = messages.slice(-3);
          const hasLoanContext = recentMessages.some(msg => 
            !msg.isUser && msg.text.includes('emprestado') && msg.text.includes('colateral')
          );
          
          if (hasLoanContext) {
            response = `Entendi. Você quer usar ${amount} ${asset} como colateral. Por favor, especifique também qual ativo e quantidade deseja tomar emprestado.\n\nExemplo: "tomar emprestado 1 ETH com ${amount} ${asset}"`;
          } else {
            const alfredResponse = await queryAlfred(text);
            response = alfredResponse.reply || alfredResponse.error || 'Não entendi. Pode repetir?';
          }
        } else {
          // Use Alfred AI for general queries
          const alfredResponse = await queryAlfred(text);
          response = alfredResponse.reply || alfredResponse.error || 'Desculpe, ocorreu um erro.';
        }
      }

    } catch (error) {
      console.error("Chat error:", error);
      response = 'Desculpe, ocorreu um erro. Tente novamente.';
    }

    // Add bot response
    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: response,
      isUser: false,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, botMessage]);
    setIsLoading(false);
  }, [messages, assets, prices, conversationContext]);

  // Helper function to check if a query is about portfolio status
  const isPortfolioStatusQuery = (query: string): boolean => {
    const lowerQuery = query.toLowerCase();
    
    const portfolioKeywords = ['portfolio', 'carteira', 'saldo', 'balanço', 'posições', 'ativos', 'investimentos'];
    const stakingKeywords = ['staking', 'staked', 'stake', 'aplicado', 'aplicação'];
    const lendingKeywords = ['empréstimos', 'lending', 'emprestado', 'lend', 'emprestar'];
    const borrowingKeywords = ['borrowed', 'borrow', 'borrowing', 'pegado emprestado', 'tomado emprestado'];
    
    return portfolioKeywords.some(keyword => lowerQuery.includes(keyword)) ||
           stakingKeywords.some(keyword => lowerQuery.includes(keyword)) ||
           lendingKeywords.some(keyword => lowerQuery.includes(keyword)) ||
           borrowingKeywords.some(keyword => lowerQuery.includes(keyword));
  };

  // Helper function to generate portfolio status responses
  const generatePortfolioStatusResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase();
    
    let response = "📊 **Status da sua carteira:**\n\n";
    
    // Portfolio overview
    const totalBalance = assets.reduce((sum, asset) => {
      const price = prices.find(p => p.symbol === asset.symbol)?.price || 0;
      return sum + (asset.amount * price);
    }, 0);
    
    response += `💰 **Saldo total:** $${totalBalance.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}\n\n`;
    
    // Assets breakdown
    if (assets.length > 0) {
      response += "🏦 **Seus ativos:**\n";
      assets.forEach(asset => {
        if (asset.amount > 0) {
          const price = prices.find(p => p.symbol === asset.symbol)?.price || 0;
          const value = asset.amount * price;
          response += `• ${asset.amount.toFixed(6)} ${asset.symbol} (~$${value.toFixed(2)})\n`;
        }
      });
      response += "\n";
    }
    
    // Staking positions
    if (lowerQuery.includes('staking') || lowerQuery.includes('stake') || stakingPositions.length > 0) {
      response += "⚡ **Posições de staking:**\n";
      if (stakingPositions.length > 0) {
        stakingPositions.forEach(position => {
          response += `• ${position.amount} ${position.asset} (APY: ${position.apy}%)\n`;
        });
      } else {
        response += "Nenhuma posição de staking ativa\n";
      }
      response += "\n";
    }
    
    // Lending positions  
    if (lowerQuery.includes('empréstimo') || lowerQuery.includes('lending') || lendingPositions.length > 0) {
      response += "📈 **Posições de empréstimo (você empresta):**\n";
      if (lendingPositions.length > 0) {
        lendingPositions.forEach(position => {
          const total = position.amount + position.interest;
          response += `• ${position.amount} ${position.asset} (Juros: +${position.interest.toFixed(6)}) = ${total.toFixed(6)} ${position.asset}\n`;
        });
      } else {
        response += "Nenhuma posição de empréstimo ativa\n";
      }
      response += "\n";
    }
    
    // Borrowing positions
    if (lowerQuery.includes('borrowed') || lowerQuery.includes('emprestado') || borrowingPositions.length > 0) {
      response += "📉 **Posições de colateral (você toma emprestado):**\n";
      if (borrowingPositions.length > 0) {
        borrowingPositions.forEach(position => {
          const total = position.amount + position.interest;
          response += `• Emprestado: ${position.amount} ${position.asset} (Juros: +${position.interest.toFixed(6)})\n`;
          response += `  Colateral: ${position.collateral.amount} ${position.collateral.asset}\n`;
        });
      } else {
        response += "Nenhuma posição de colateral ativa\n";
      }
    }
    
    return response;
  };

  // Helper function to get action description for confirmation dialog
  const getActionDescription = (command: any): string => {
    switch (command.action) {
      case 'swap':
        return `Trocar ${command.amount} ${command.fromToken || command.fromTokenName} por ${command.toToken || command.toTokenName}`;
      case 'staking':
        return `Fazer staking de ${command.amount} ${command.token}`;
      case 'lending':
        return `Emprestar ${command.amount} ${command.token}`;
      case 'borrowing':
        return `Tomar emprestado ${command.amount} ${command.token}`;
      default:
        return 'Executar operação';
    }
  };

  const toggleMinimized = () => {
    setIsMinimized(!isMinimized);
  };

  const clearConfirmation = () => {
    setPendingConfirmation(null);
  };

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    conversationContext,
    assets,
    prices
  };
};
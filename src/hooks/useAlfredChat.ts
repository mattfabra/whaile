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
import { useIntentParser, Intent } from '@/components/alfred/useIntentParser';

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
      const requiredCollateralValueUSD = borrowValueUSD / ltvRatio;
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
    
    // Check if we have loan intent first
    const loanIntent = parseLoanIntent(text);
    
    setIsLoading(true);
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser: true,
      timestamp: new Date(),
    };
    
    addMessage(userMessage);
    
    try {
      let response = '';
      
      // Handle loan-related queries with immediate validation
      if (loanIntent && loanIntent.isOperation) {
        // For borrowing operations, provide clear guidance
        const borrowPrice = prices.find(p => p.symbol === loanIntent.borrowAsset)?.price || 0;
        const borrowValueUSD = loanIntent.borrowAmount * borrowPrice;
        
        if (borrowPrice > 0) {
          // Calculate available collateral options
          const availableAssets = assets.filter(asset => 
            asset.amount > 0 && 
            ASSET_RISK_FACTORS[asset.symbol] &&
            asset.symbol !== loanIntent.borrowAsset
          );
          
          if (availableAssets.length === 0) {
            response = `Para tomar ${loanIntent.borrowAmount} ${loanIntent.borrowAsset} emprestado, você precisa ter ativos disponíveis como colateral. Atualmente você não possui ativos suficientes em sua carteira.`;
          } else {
            // If collateral specified, validate and proceed
            if (loanIntent.collateralAsset && loanIntent.collateralAmount) {
              response = `Validando colateral especificado: ${loanIntent.collateralAmount} ${loanIntent.collateralAsset}...`;
              
              // Process the full command
              const command = checkForLoanOperationCommand(text);
              if (command) {
                const confirmation = createTransactionConfirmation(command);
                setPendingConfirmation(confirmation);
                response = `✅ Empréstimo configurado. Aguardando confirmação para tomar ${loanIntent.borrowAmount} ${loanIntent.borrowAsset} com ${loanIntent.collateralAmount} ${loanIntent.collateralAsset} de colateral.`;
              }
            } else {
              response = `Ok! Para tomar ${loanIntent.borrowAmount} ${loanIntent.borrowAsset} (~$${borrowValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}), você precisa escolher um colateral.\n\nResponda com a quantidade e o ativo desejado (ex: "3500 USDT").`;
            }
          }
        } else {
          response = `Não foi possível obter o preço atual de ${loanIntent.borrowAsset}. Tente novamente.`;
        }
      } else {
        // Handle sequential conversation for missing information
        const intentParser = useIntentParser(text);
        
        // Check if user is responding to a previous request
        const lowerText = text.toLowerCase().trim();
        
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
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        isUser: false,
        timestamp: new Date(),
      };
      
      addMessage(botMessage);
    } catch (error) {
      console.error('Error in Alfred chat:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Desculpe, ocorreu um erro. Tente novamente.',
        isUser: false,
        timestamp: new Date(),
      };
      addMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [messages, prices, assets]);

  // Helper functions for portfolio status queries
  const isPortfolioStatusQuery = (text: string): boolean => {
    const lowerText = text.toLowerCase();
    
    // Check for lending status queries specifically
    const isLendingStatusQuery = lowerText.includes('meus empréstimos') ||
                                lowerText.includes('status de empréstimos') ||
                                lowerText.includes('quanto tenho emprestado') ||
                                lowerText.includes('empréstimos ativos') ||
                                lowerText.includes('posições de empréstimo') ||
                                (lowerText.includes('empréstimo') && (lowerText.includes('status') || lowerText.includes('situação')));
    
    // Check for operation intents - if it has quantity + token, it's NOT a status query
    const hasOperationIntent = /\d+(?:\.\d+)?\s+[A-Z]{2,10}/i.test(text) && 
                              (lowerText.includes('tomar emprestado') || 
                               lowerText.includes('pegar emprestado') ||
                               lowerText.includes('quero pegar') ||
                               lowerText.includes('quero tomar') ||
                               lowerText.includes('emprestimo') ||
                               lowerText.includes('empréstimo'));
    
    // If has operation intent, it's NOT a status query (priority rule)
    if (hasOperationIntent) return false;
    
    const generalStatusKeywords = [
      'como está', 'status', 'situação', 'posições', 'portfólio', 'portfolio',
      'staking', 'seguro', 'insurance',
      'meu staking', 'meu seguro', 'meu portfólio'
    ];
    
    return isLendingStatusQuery || generalStatusKeywords.some(keyword => lowerText.includes(keyword));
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
    
    // Lending status (borrowing positions)
    if (query.includes('empréstimo') || query.includes('emprestimo') || query.includes('meus empréstimos')) {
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
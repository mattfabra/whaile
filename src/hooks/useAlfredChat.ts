import { useState, useCallback } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useBorrowing } from '@/hooks/useBorrowing';
import { useWallet } from '@/contexts/WalletContext';
import { validateFinancialBalance } from '@/utils/financialValidation';
import { priceStore } from '@/services/crypto/price/priceStore';
import { stakingConfig } from '@/components/staking/config';
import { 
  resolveTokenFromText, 
  generateTokenClarificationMessage, 
  generateUnknownTokenMessage,
  TokenResolutionResult
} from '@/services/alfred/tokenNormalization';

// Token normalizer helper functions
const stripAccents = (str: string): string => {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
};

const extractTokenSymbolFromText = (text: string): string | null => {
  if (!text) return null;
  
  // Clean and normalize text
  const cleaned = stripAccents(text.toLowerCase())
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
    
  // Common auxiliary words to skip in Portuguese
  const auxiliaryWords = ['de', 'para', 'por', 'com', 'em', 'do', 'da', 'dos', 'das', 'o', 'a', 'os', 'as',
    'um', 'uma', 'uns', 'umas', 'no', 'na', 'nos', 'nas', 'pelo', 'pela', 'pelos', 'pelas',
    'ao', 'aos', 'à', 'às', 'este', 'esta', 'estes', 'estas', 'esse', 'essa', 'esses', 'essas',
    'aquele', 'aquela', 'aqueles', 'aquelas', 'meu', 'minha', 'meus', 'minhas', 'seu', 'sua', 'seus', 'suas',
    'nosso', 'nossa', 'nossos', 'nossas', 'vosso', 'vossa', 'vossos', 'vossas', 'dele', 'dela', 'deles', 'delas',
    'me', 'te', 'se', 'nos', 'vos', 'lhe', 'lhes', 'mim', 'ti', 'si', 'nós', 'vós', 'eles', 'elas'
  ];
  
  // Split text into words and filter out auxiliary words
  const words = cleaned.split(/\s+/).filter(word => 
    word.length > 0 && !auxiliaryWords.includes(word)
  );
  
  // Try to find tokens in the available data
  const availableTokens = priceStore.prices || [];
  const tokenMap = new Map<string, string>();
  
  // Add symbols
  availableTokens.forEach(token => {
    tokenMap.set(token.symbol.toLowerCase(), token.symbol);
  });
  
  // Add full names
  availableTokens.forEach(token => {
    tokenMap.set(token.name.toLowerCase(), token.symbol);
  });
  
  // Look for direct matches first
  for (const word of words) {
    if (tokenMap.has(word)) {
      return tokenMap.get(word) || null;
    }
  }
  
  // Look for multi-word matches
  for (let i = 0; i < words.length - 1; i++) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (tokenMap.has(pair)) {
      return tokenMap.get(pair) || null;
    }
  }
  
  return null;
};

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  command?: any;
}

export interface TransactionConfirmation {
  action: string;
  details: Record<string, any>;
  onConfirm: () => void;
  onCancel: () => void;
}

// Enhanced operation state management
export interface OperationState {
  action: 'staking' | 'swap' | 'lending' | 'borrowing' | 'insurance';
  slots: {
    // Common slots
    token?: string;
    amount?: number;
    period?: number;
    
    // Swap specific
    fromToken?: string;
    toToken?: string;
    
    // Borrowing specific
    collateral?: string;
    collateralAmount?: number;
    
    // Token names for display
    tokenName?: string;
    fromTokenName?: string;
    toTokenName?: string;
    collateralName?: string;
    
    // Additional metadata
    apr?: number;
    apy?: number;
    
    // Index signature to allow dynamic properties
    [key: string]: string | number | undefined;
  };
  missingSlots: string[];
  isComplete: boolean;
  userIntent: string; // Store original user message for context
}

export interface OperationContext {
  action: string;
  slots: any;
  missingSlots: string[];
  isComplete: boolean;
}

export interface TokenDisambiguation {
  type: 'token_disambiguation';
  originalInput: string;
  candidates: Array<{ symbol: string; similarity: number }>;
  contextSlot: string;
  operationContext?: OperationContext;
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

      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'swap');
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

      // Execute simple swap simulation
      console.log("Simulating swap execution", {
        fromToken: command.fromToken,
        toToken: command.toToken,
        amount: command.amount
      });
      
      const successMessage = {
        id: Date.now().toString(),
        text: `✅ Swap executado com sucesso!\n\n📊 **Detalhes da operação:**\n• Valor: ${command.amount} ${command.fromToken || command.fromTokenName}\n• Convertido para: ${command.toToken || command.toTokenName}\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Confirmado`,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(successMessage);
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
      
      // Validar saldo antes do staking - use better precision for balance validation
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

      // Use more lenient validation for staking to avoid rounding errors
      const tolerance = 0.000001; // Small tolerance for floating point precision
      const requiredAmount = command.amount;
      const availableAmount = userAsset.amount;
      
      if (availableAmount < (requiredAmount - tolerance)) {
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Disponível: ${availableAmount.toFixed(6)} ${command.token}, Necessário: ${requiredAmount.toFixed(6)} ${command.token}`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }

      // Get proper APY from staking config
      const stakingPool = stakingConfig.stakingPools.find(pool => pool.symbol === command.token);
      const apy = stakingPool ? parseFloat(stakingPool.apy.replace('%', '')) : 5.0;

      // Execute staking
      await stake(command.token, command.amount, command.period || 30);
      
      const successMessage = {
        id: Date.now().toString(),
        text: `✅ Staking iniciado com sucesso!\n\n📊 **Detalhes da operação:**\n• Token: ${command.token}\n• Quantidade: ${command.amount}\n• Período: ${command.period || 'Flexível'} dias\n• APY: ${apy}%\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Ativo`,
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

      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'lending');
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

      // Execute lending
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
      
      // Validar colateral antes do empréstimo
      const collateralAsset = command.collateral || 'ETH';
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

      const validation = validateFinancialBalance(userCollateral.amount, command.amount * 1.5, 'borrowing');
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
        command.amount * 1.5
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
  const [operationContext, setOperationContext] = useState<OperationContext | null>(null);
  const [operationState, setOperationState] = useState<OperationState | null>(null);
  const [pendingBorrowingIntent, setPendingBorrowingIntent] = useState<any>(null);
  const [tokenDisambiguation, setTokenDisambiguation] = useState<TokenDisambiguation | null>(null);
  const [awaitingSlot, setAwaitingSlot] = useState<{
    slot: string;
    action: string;
    attempts: number;
    lastQuestion: string;
  } | null>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();
  const { executeTrade } = useTradeActions();

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  // Enhanced slot filling system
  const initializeOperationState = (action: OperationState['action'], userIntent: string, initialData: Partial<OperationState['slots']> = {}): OperationState => {
    const baseSlots = { ...initialData };
    const allPossibleSlots = getRequiredSlotsForAction(action);
    const missingSlots = allPossibleSlots.filter(slot => !baseSlots[slot as keyof typeof baseSlots]);
    
    return {
      action,
      slots: baseSlots,
      missingSlots,
      isComplete: missingSlots.length === 0,
      userIntent
    };
  };

  const getRequiredSlotsForAction = (action: OperationState['action']): string[] => {
    switch (action) {
      case 'staking':
        return ['token', 'amount'];
      case 'swap':
        return ['fromToken', 'toToken', 'amount'];
      case 'lending':
        return ['token', 'amount'];
      case 'borrowing':
        return ['token', 'amount', 'collateral', 'collateralAmount'];
      case 'insurance':
        return ['token', 'amount'];
      default:
        return [];
    }
  };

  const updateOperationState = (updates: Partial<OperationState['slots']>): OperationState | null => {
    if (!operationState) return null;
    
    const updatedSlots = { ...operationState.slots, ...updates };
    const allPossibleSlots = getRequiredSlotsForAction(operationState.action);
    const missingSlots = allPossibleSlots.filter(slot => !updatedSlots[slot as keyof typeof updatedSlots]);
    
    return {
      ...operationState,
      slots: updatedSlots,
      missingSlots,
      isComplete: missingSlots.length === 0
    };
  };

  const generateMissingSlotQuestion = (action: OperationState['action'], missingSlot: string, context: OperationState, attemptCount: number = 0): string => {
    // Generate different messages based on attempt count to avoid loops
    const getVariedQuestion = (baseQuestion: string, examples?: string[]): string => {
      if (attemptCount === 0) {
        return baseQuestion;
      } else if (attemptCount === 1) {
        return `${baseQuestion}${examples ? ` (ex: ${examples.join(', ')})` : ''}`;
      } else {
        return `Ainda preciso dessa informação. ${baseQuestion}${examples ? ` Por favor, digite apenas: ${examples.join(' ou ')}` : ''}`;
      }
    };
    
    switch (action) {
      case 'staking':
        if (missingSlot === 'token') return getVariedQuestion("Qual token você gostaria de fazer staking?", ["BTC", "ETH", "USDT"]);
        if (missingSlot === 'amount') return getVariedQuestion("Qual quantidade você gostaria de fazer staking?", ["100", "1.5", "0.01"]);
        if (missingSlot === 'period') return getVariedQuestion("Por quantos dias gostaria de manter no staking?", ["30", "60", "90"]);
        break;
        
      case 'swap':
        if (missingSlot === 'fromToken') return getVariedQuestion("Qual token você quer trocar?", ["USDT", "BTC", "ETH"]);
        if (missingSlot === 'toToken') {
          const fromToken = context.slots.fromTokenName || context.slots.fromToken;
          const baseQuestion = fromToken ? `Por qual token você quer trocar o ${fromToken}?` : "Por qual token você quer trocar?";
          return getVariedQuestion(baseQuestion, ["XRP", "ADA", "DOT"]);
        }
        if (missingSlot === 'amount') {
          const fromToken = context.slots.fromTokenName || context.slots.fromToken;
          const baseQuestion = fromToken ? `Qual quantidade de ${fromToken} você quer trocar?` : "Qual quantidade você quer trocar?";
          return getVariedQuestion(baseQuestion, ["1000", "0.5", "2.5"]);
        }
        break;
        
      case 'lending':
        if (missingSlot === 'token') return getVariedQuestion("Qual token você gostaria de emprestar?", ["USDT", "BTC", "ETH"]);
        if (missingSlot === 'amount') return getVariedQuestion("Qual quantidade você gostaria de emprestar?", ["100", "1.5", "0.01"]);
        break;
        
      case 'borrowing':
        if (missingSlot === 'token') return getVariedQuestion("Qual token você gostaria de tomar emprestado?", ["USDT", "BTC", "ETH"]);
        if (missingSlot === 'amount') return getVariedQuestion("Qual quantidade você gostaria de tomar emprestado?", ["100", "1.5", "0.01"]);
        if (missingSlot === 'collateral') return getVariedQuestion("Qual token você quer usar como colateral?", ["ETH", "BTC", "USDT"]);
        if (missingSlot === 'collateralAmount') {
          const collateralName = context.slots.collateralName || context.slots.collateral || 'USDT';
          const baseQuestion = `Qual valor de ${collateralName} você pretende usar como colateral?`;
          return getVariedQuestion(baseQuestion, ["150", "2.0", "1500"]);
        }
        break;
    }
    
    return "Por favor, forneça as informações adicionais necessárias.";
  };

  const createTransactionConfirmation = (command: any): TransactionConfirmation => {
    return {
      action: command.action,
      details: {
        amount: command.amount,
        fromToken: command.fromToken,
        toToken: command.toToken,
        token: command.token,
        collateral: command.collateral,
        period: command.period,
        apr: command.apr,
        type: command.action.toUpperCase(),
        description: getActionDescription(command)
      },
      onConfirm: async () => {
        console.log("Transaction confirmed:", command);
        
        // Clear confirmation state
        setPendingConfirmation(null);
        
        // Execute the transaction based on action type with fresh data
        if (command.action === 'swap') {
          // Use executeTrade for proper wallet balance updates
          const tradeDetails = {
            type: 'SWAP' as const,
            fromCrypto: command.fromToken,
            toCrypto: command.toToken,
            fromAmount: command.amount,
            toAmount: 0, // Will be calculated
            price: 0, // Will be calculated
            fee: 0,
            availableBalance: 0, // Will be calculated
            fromCryptoName: command.details?.fromTokenName,
            toCryptoName: command.details?.toTokenName
          };
          
          const result = await executeTrade(tradeDetails);
          if (result.success) {
            const successMessage: Message = {
              id: Date.now().toString(),
              text: `✅ Swap executado com sucesso!\n\n📊 **Detalhes da operação:**\n• Valor: ${command.amount} ${command.fromToken}\n• Convertido para: ${command.toToken}\n• Horário: ${new Date().toLocaleString('pt-BR')}\n• Status: Confirmado`,
              isUser: false,
              timestamp: new Date()
            };
            addMessage(successMessage);
          } else {
            const errorMessage: Message = {
              id: Date.now().toString(),
              text: `❌ Erro no swap: ${result.message}`,
              isUser: false,
              timestamp: new Date()
            };
            addMessage(errorMessage);
          }
        } else if (command.action === 'staking') {
          await executeStaking(command, addMessage);
        } else if (command.action === 'lending') {
          await executeLending(command, addMessage);
        } else if (command.action === 'borrowing') {
          await executeBorrowing(command, addMessage);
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
        setMessages(prev => [...prev, cancelMessage]);
      }
    };
  };

  // Enhanced token resolution with disambiguation
  const resolveTokenInContext = (text: string, contextSlot: string, currentContext?: OperationContext): { 
    resolved: boolean; 
    symbol?: string; 
    needsDisambiguation?: boolean;
    needsClarification?: boolean;
  } => {
    if (!text) return { resolved: false };
    
    const result = resolveTokenFromText(text);
    
    switch (result.type) {
      case 'exact':
        return { resolved: true, symbol: result.symbol };
      
      case 'ambiguous':
        // Set up disambiguation state
        setTokenDisambiguation({
          type: 'token_disambiguation',
          originalInput: result.originalInput!,
          candidates: result.candidates!,
          contextSlot,
          operationContext: currentContext
        });
        return { resolved: false, needsDisambiguation: true };
      
      case 'unknown':
      default:
        return { resolved: false, needsClarification: true };
    }
  };

  // Enhanced token parser specifically for slot-filling responses
  const parseTokenAnswer = (text: string): string | null => {
    if (!text) return null;
    
    console.log("🔍 [TOKEN_PARSER] Parsing token answer:", text);
    
    // Clean and normalize text
    const cleaned = text.trim().toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Handle common prefixes that users might add
    const prefixPatterns = [
      /^(por|para|com|em|de|o|a|os|as|um|uma)\s+(.+)$/,
      /^(trocar|por)\s+(.+)$/,
      /^(quero|quer|queria)\s+(.+)$/
    ];
    
    let tokenText = cleaned;
    for (const pattern of prefixPatterns) {
      const match = cleaned.match(pattern);
      if (match && match[2]) {
        tokenText = match[2];
        break;
      }
    }
    
    console.log("🔍 [TOKEN_PARSER] Cleaned token text:", tokenText);
    
    const availableTokens = priceStore.prices || [];
    
    // Direct symbol match (case insensitive)
    const exactMatch = availableTokens.find(token => 
      token.symbol.toLowerCase() === tokenText ||
      token.name.toLowerCase() === tokenText
    );
    
    if (exactMatch) {
      console.log("✅ [TOKEN_PARSER] Found exact match:", exactMatch.symbol);
      return exactMatch.symbol;
    }
    
    // Check if it's a simple 2-6 letter symbol (common crypto format)
    if (/^[a-z]{2,6}$/i.test(tokenText)) {
      // Try to find it in available tokens with partial matching
      const partialMatch = availableTokens.find(token => 
        token.symbol.toLowerCase().includes(tokenText) ||
        token.name.toLowerCase().includes(tokenText)
      );
      
      if (partialMatch) {
        console.log("✅ [TOKEN_PARSER] Found partial match:", partialMatch.symbol);
        return partialMatch.symbol;
      }
      
      // For short symbols, assume they're valid crypto symbols
      const upperToken = tokenText.toUpperCase();
      console.log("✅ [TOKEN_PARSER] Assuming valid crypto symbol:", upperToken);
      return upperToken;
    }
    
    // Fuzzy matching for longer names
    const fuzzyMatch = availableTokens.find(token => {
      const tokenName = token.name.toLowerCase();
      const tokenSymbol = token.symbol.toLowerCase();
      return tokenName.includes(tokenText) || 
             tokenSymbol.includes(tokenText) ||
             tokenText.includes(tokenName) ||
             tokenText.includes(tokenSymbol);
    });
    
    if (fuzzyMatch) {
      console.log("✅ [TOKEN_PARSER] Found fuzzy match:", fuzzyMatch.symbol);
      return fuzzyMatch.symbol;
    }
    
    console.log("❌ [TOKEN_PARSER] No match found");
    return null;
  };

  // ENHANCED utility function to normalize PT-BR numbers
  const normalizeNumber = (text: string): number => {
    if (!text) return 0;
    
    // Clean the text first - remove spaces and non-numeric chars except periods and commas
    let cleanText = text.trim().replace(/[^\d.,]/g, '');
    
    // Handle edge cases
    if (!cleanText) return 0;
    if (cleanText === '.' || cleanText === ',') return 0;
    
    // Handle Brazilian number format where comma is decimal separator
    // Examples: \"1.500,50\" -> 1500.50, \"0,01\" -> 0.01, \"123\" -> 123
    
    // Count commas and periods to determine format
    const commaCount = (cleanText.match(/,/g) || []).length;
    const periodCount = (cleanText.match(/\./g) || []).length;
    
    if (commaCount === 0 && periodCount === 0) {
      // No separators, just a plain integer
      return parseFloat(cleanText) || 0;
    }
    
    if (commaCount === 1 && periodCount === 0) {
      // Only comma - it's the decimal separator
      return parseFloat(cleanText.replace(',', '.')) || 0;
    }
    
    if (commaCount === 0 && periodCount === 1) {
      // Only period - could be thousands or decimal
      const parts = cleanText.split('.');
      if (parts[1] && parts[1].length <= 2) {
        // Likely decimal (e.g., \"123.45\")
        return parseFloat(cleanText) || 0;
      } else {
        // Likely thousands separator (e.g., \"1.500\")
        return parseFloat(cleanText.replace('.', '')) || 0;
      }
    }
    
    if (commaCount === 1 && periodCount >= 1) {
      // Mixed format like \"1.500,50\" or \"1.234.500,50\"
      const lastCommaIndex = cleanText.lastIndexOf(',');
      const beforeDecimal = cleanText.substring(0, lastCommaIndex).replace(/\\./g, '');
      const afterDecimal = cleanText.substring(lastCommaIndex + 1);
      return parseFloat(`${beforeDecimal}.${afterDecimal}`) || 0;
    }
    
    if (commaCount >= 2) {
      // Multiple commas - remove all commas and treat as integer
      return parseFloat(cleanText.replace(/,/g, '')) || 0;
    }
    
    // Fallback: try to parse as-is
    return parseFloat(cleanText.replace(',', '.')) || 0;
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
      console.log("Processing user message:", text);
      console.log("Current operation state:", operationState);
      
      // Handle token disambiguation responses first
      if (tokenDisambiguation) {
        const lowerText = text.toLowerCase().trim();
        
        if (lowerText === 'sim' || lowerText === 'yes') {
          // User confirmed the first candidate
          const selectedToken = tokenDisambiguation.candidates[0].symbol;
          
          if (operationState) {
            // Update the operation state with the selected token
            const updates = { [tokenDisambiguation.contextSlot]: selectedToken };
            const updatedState = updateOperationState(updates);
            
            if (updatedState) {
              setOperationState(updatedState);
              
              if (updatedState.isComplete) {
                // Operation complete, create confirmation
                const command = {
                  action: updatedState.action,
                  ...updatedState.slots
                };
                
                if (updatedState.action === 'borrowing') {
                  setPendingBorrowingIntent(command);
                } else {
                  setPendingConfirmation(createTransactionConfirmation(command));
                }
                
                const assistantMessage: Message = {
                  id: (Date.now() + 1).toString(),
                  text: "Perfeito! Vou abrir o diálogo de confirmação com os detalhes.",
                  isUser: false,
                  timestamp: new Date()
                };
                setMessages(prev => [...prev, assistantMessage]);
                setOperationState(null); // Clear completed operation
              } else {
                // Still missing information
                const nextQuestion = generateMissingSlotQuestion(
                  updatedState.action, 
                  updatedState.missingSlots[0], 
                  updatedState
                );
                
                const assistantMessage: Message = {
                  id: (Date.now() + 1).toString(),
                  text: `Entendi, ${selectedToken}. ${nextQuestion}`,
                  isUser: false,
                  timestamp: new Date()
                };
                setMessages(prev => [...prev, assistantMessage]);
              }
            }
          }
          
          setTokenDisambiguation(null);
          setIsLoading(false);
          return;
        } else if (lowerText === 'não' || lowerText === 'nao' || lowerText === 'no') {
          // User rejected, ask again within context
          if (operationState) {
            const nextQuestion = generateMissingSlotQuestion(
              operationState.action,
              tokenDisambiguation.contextSlot,
              operationState
            );
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          } else {
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Por favor, especifique qual token você gostaria de usar na operação.",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          }
          
          setTokenDisambiguation(null);
          setIsLoading(false);
          return;
        }
        
        // Clear disambiguation if user sends other text
        setTokenDisambiguation(null);
      }

      // Handle ongoing operation state (slot filling)
      if (operationState && !operationState.isComplete) {
        console.log("🔄 [SLOT_FILLING] Continuing operation:", operationState.action, "Missing slots:", operationState.missingSlots);
        console.log("🔄 [SLOT_FILLING] Current slots:", operationState.slots);
        console.log("🔄 [SLOT_FILLING] User input:", text);
        
        const nextMissingSlot = operationState.missingSlots[0];
        let updates: Partial<OperationState['slots']> = {};
        let shouldContinue = true;
        
        // Parse user input based on the missing slot
        if (nextMissingSlot === 'amount' || nextMissingSlot === 'collateralAmount') {
          const amount = normalizeNumber(text);
          console.log("🔢 [SLOT_FILLING] Parsed amount:", amount, "from:", text);
          if (amount > 0) {
            updates[nextMissingSlot as keyof OperationState['slots']] = amount;
          } else {
            shouldContinue = false;
            console.log("❌ [SLOT_FILLING] Invalid amount");
          }
        } else if (nextMissingSlot === 'period') {
          // Enhanced period parsing for Portuguese
          const periodMatch = text.match(/(\d+)/);
          if (periodMatch) {
            updates.period = parseInt(periodMatch[1]);
            console.log("📅 [SLOT_FILLING] Parsed period:", updates.period);
          } else {
            shouldContinue = false;
            console.log("❌ [SLOT_FILLING] Invalid period");
          }
        } else if (nextMissingSlot.includes('token') || nextMissingSlot === 'collateral') {
          console.log("🪙 [SLOT_FILLING] Parsing token for slot:", nextMissingSlot);
          
          // Use the enhanced token parser
          let token = parseTokenAnswer(text);
          
          // Fallback to the old method if new parser fails
          if (!token) {
            console.log("🔄 [SLOT_FILLING] Fallback to old token extraction");
            token = extractTokenSymbolFromText(text);
          }
          
          if (token) {
            console.log("✅ [SLOT_FILLING] Found token:", token);
            updates[nextMissingSlot as keyof OperationState['slots']] = token;
            // Also set the display name version
            if (nextMissingSlot === 'token') updates.tokenName = token;
            if (nextMissingSlot === 'fromToken') updates.fromTokenName = token;
            if (nextMissingSlot === 'toToken') updates.toTokenName = token;
            if (nextMissingSlot === 'collateral') updates.collateralName = token;
          } else {
            console.log("🔍 [SLOT_FILLING] Token not found, trying disambiguation");
            // Try token resolution for disambiguation
            const resolution = resolveTokenInContext(text, nextMissingSlot, operationState);
            if (resolution.needsDisambiguation) {
              console.log("🔀 [SLOT_FILLING] Disambiguation needed");
              shouldContinue = false; // disambiguation flow will handle it
            } else if (resolution.resolved && resolution.symbol) {
              console.log("✅ [SLOT_FILLING] Resolved token:", resolution.symbol);
              updates[nextMissingSlot as keyof OperationState['slots']] = resolution.symbol;
              if (nextMissingSlot === 'token') updates.tokenName = resolution.symbol;
              if (nextMissingSlot === 'fromToken') updates.fromTokenName = resolution.symbol;
              if (nextMissingSlot === 'toToken') updates.toTokenName = resolution.symbol;
              if (nextMissingSlot === 'collateral') updates.collateralName = resolution.symbol;
            } else {
              console.log("❌ [SLOT_FILLING] Token resolution failed");
              shouldContinue = false;
            }
          }
        }
        
        if (shouldContinue && Object.keys(updates).length > 0) {
          console.log("✅ [SLOT_FILLING] Processing updates:", updates);
          
          const updatedState = updateOperationState(updates);
          if (updatedState) {
            setOperationState(updatedState);
            setAwaitingSlot(null); // Clear awaiting state on successful update
            
            if (updatedState.isComplete) {
              // Operation complete, create confirmation
              const command = {
                action: updatedState.action,
                ...updatedState.slots
              };
              
              console.log("🎯 [SLOT_FILLING] Operation complete:", command);
              
              if (updatedState.action === 'borrowing') {
                setPendingBorrowingIntent(command);
              } else {
                setPendingConfirmation(createTransactionConfirmation(command));
              }
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Perfeito! Vou abrir o diálogo de confirmação para você revisar os detalhes.",
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
              setOperationState(null); // Clear completed operation
            } else {
              // Ask for next missing information
              const nextMissingSlot = updatedState.missingSlots[0];
              console.log("🔄 [SLOT_FILLING] Next missing slot:", nextMissingSlot);
              
              const nextQuestion = generateMissingSlotQuestion(
                updatedState.action,
                nextMissingSlot,
                updatedState,
                0 // Reset attempt count for new slot
              );
              
              // Update awaiting slot state
              setAwaitingSlot({
                slot: nextMissingSlot,
                action: updatedState.action,
                attempts: 0,
                lastQuestion: nextQuestion
              });
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: nextQuestion,
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
            }
          }
          
          setIsLoading(false);
          return;
        } else if (!tokenDisambiguation) {
          // If we couldn't parse the input and not in disambiguation
          console.log("❌ [SLOT_FILLING] Failed to parse input for slot:", nextMissingSlot, "Input:", text);
          
          // Check if we're repeating the same slot
          const currentAttempts = awaitingSlot?.slot === nextMissingSlot ? (awaitingSlot.attempts + 1) : 1;
          
          // Generate error message based on slot type and attempt count
          let errorMessage = "Não consegui entender.";
          if (nextMissingSlot.includes('token') || nextMissingSlot === 'collateral') {
            if (currentAttempts <= 2) {
              errorMessage = `Não consegui identificar o token "${text}".`;
            } else {
              errorMessage = `Ainda não consegui identificar "${text}" como um token válido.`;
            }
          } else if (nextMissingSlot === 'amount' || nextMissingSlot === 'collateralAmount') {
            errorMessage = `"${text}" não parece ser um valor numérico válido.`;
          } else if (nextMissingSlot === 'period') {
            errorMessage = `Não consegui identificar quantos dias em "${text}".`;
          }
          
          const currentQuestion = generateMissingSlotQuestion(
            operationState.action,
            nextMissingSlot,
            operationState,
            currentAttempts
          );
          
          // Update awaiting slot state
          setAwaitingSlot({
            slot: nextMissingSlot,
            action: operationState.action,
            attempts: currentAttempts,
            lastQuestion: currentQuestion
          });
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `${errorMessage} ${currentQuestion}`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
          setIsLoading(false);
          return;
        }
      }
      
      // Clear stale operation state if user starts a new explicit action
      const hasNewAction = /\b(swap|trocar|staking|emprestar|emprestimo|tomar emprestado|seguro)\b/i.test(text);
      if (hasNewAction && (operationContext || operationState)) {
        console.log("Clearing stale operation state for new action");
        setOperationContext(null);
        setOperationState(null);
      }
      
      // Handle borrowing context continuation
      if (operationContext && operationContext.action === 'borrowing' && operationContext.missingSlots.includes('collateralAmount')) {
        const collateralAmount = normalizeNumber(text);
        if (collateralAmount > 0) {
          console.log("Setting collateral amount in context:", collateralAmount);
          
          // Complete the borrowing operation context
          const completedContext = {
            ...operationContext,
            slots: {
              ...operationContext.slots,
              collateralAmount: collateralAmount
            },
            missingSlots: operationContext.missingSlots.filter(slot => slot !== 'collateralAmount'),
            isComplete: true
          };
          
          // Create borrowing intent and show dialog
          const borrowingIntent = {
            action: 'borrowing',
            token: completedContext.slots.token,
            amount: completedContext.slots.amount,
            collateral: completedContext.slots.collateral,
            collateralAmount: collateralAmount,
            details: {
              tokenName: completedContext.slots.tokenName,
              collateralName: completedContext.slots.collateralName
            }
          };
          
          console.log("Creating borrowing intent from context:", borrowingIntent);
          setPendingBorrowingIntent(borrowingIntent);
          setOperationContext(null); // Clear context
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Perfeito! Vou abrir o diálogo de confirmação do empréstimo com os detalhes que você forneceu.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
          setIsLoading(false);
          return;
        }
      }

      // Check for insurance intent
      if (text.toLowerCase().includes('seguro')) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: "Para funcionalidades de seguro, visite nossa seção especializada onde você pode proteger seus ativos crypto e participar de pools de seguro descentralizado.",
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, assistantMessage]);
        return;
      }

      const response = await queryAlfred(text);
      console.log("Alfred raw response:", response);

      // Check if response contains JSON that should trigger UI components
      let parsedCommand = null;
      try {
        // Try to extract JSON from the response
        const responseText = typeof response === 'string' ? response : response?.reply || '';
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedCommand = JSON.parse(jsonMatch[0]);
          console.log("Parsed command from response:", parsedCommand);
        }
      } catch (e) {
        // Not JSON, continue normally
      }

      if (parsedCommand && parsedCommand.action) {
        console.log("Processing parsed command:", parsedCommand);
        
        // Route to appropriate dialog based on action
        if (parsedCommand.action === 'borrowing' || parsedCommand.action === 'borrow') {
          console.log("Setting pending borrowing intent:", parsedCommand);
          setPendingBorrowingIntent(parsedCommand);
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Vou abrir o diálogo de empréstimo para você configurar os detalhes.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        } else if (['swap', 'staking', 'lending'].includes(parsedCommand.action)) {
          // Create transaction confirmation for these actions
          const confirmation = createTransactionConfirmation(parsedCommand);
          console.log("Setting pending confirmation:", confirmation);
          setPendingConfirmation(confirmation);
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Vou abrir o diálogo de confirmação para você revisar os detalhes da transação.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        } else if (parsedCommand.action === 'insurance') {
          // Handle insurance actions
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Para funcionalidades de seguro, visite nossa seção especializada onde você pode proteger seus ativos crypto e participar de pools de seguro descentralizado.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        } else {
          // Fallback for other actions - show normal text instead of raw JSON
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: typeof response === 'string' ? response : response?.reply || "Operação reconhecida. Por favor, use a interface apropriada para continuar.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        }
      } else {
        // No valid JSON found - try local fallback parsers
        const responseText = typeof response === 'string' ? response : response?.reply || '';
        
        // Enhanced local fallback parsers with operation state management
        let localCommand = null;
        const originalText = text.toLowerCase();
        
        // Staking fallback parser
        if (originalText.includes('staking') || originalText.includes('stake') || originalText.includes('alocar') || originalText.includes('aplicar')) {
          const amount = normalizeNumber(text);
          const token = extractTokenSymbolFromText(text);
          const periodMatch = text.match(/(\d+)\s*(dia|day)/i);
          const period = periodMatch ? parseInt(periodMatch[1]) : 30;
          
          if (amount > 0 && token) {
            localCommand = {
              action: 'staking',
              token: token,
              amount: amount,
              period: period,
              details: {
                tokenName: token
              }
            };
          } else {
            // Initialize operation state for incomplete staking request
            const initialData: Partial<OperationState['slots']> = {};
            if (amount > 0) initialData.amount = amount;
            if (token) { 
              initialData.token = token;
              initialData.tokenName = token;
            }
            if (period) initialData.period = period;
            
            const newState = initializeOperationState('staking', text, initialData);
            setOperationState(newState);
            
            const nextQuestion = generateMissingSlotQuestion(newState.action, newState.missingSlots[0], newState);
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            setIsLoading(false);
            return;
          }
        }
        
        // Swap fallback parser
        else if (originalText.includes('swap') || originalText.includes('trocar') || originalText.includes('converter')) {
          const amount = normalizeNumber(text);
          
          // Better token extraction for swaps - look for all token mentions
          const availableTokens = priceStore.prices || [];
          const foundTokens: string[] = [];
          
          // Split text into words and check each for tokens
          const words = text.split(/\s+/);
          for (const word of words) {
            const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
            const token = availableTokens.find(t => 
              t.symbol.toLowerCase() === cleanWord || 
              t.name.toLowerCase() === cleanWord
            );
            if (token && !foundTokens.includes(token.symbol)) {
              foundTokens.push(token.symbol);
            }
          }
          
          // Also try the old extraction method as fallback
          const oldTokens = text.split(/\s+/).map(extractTokenSymbolFromText).filter(Boolean);
          oldTokens.forEach(token => {
            if (token && !foundTokens.includes(token)) {
              foundTokens.push(token);
            }
          });
          
          console.log("Swap parser found tokens:", foundTokens, "Amount:", amount);
          
          if (amount > 0 && foundTokens.length >= 2) {
            localCommand = {
              action: 'swap',
              fromToken: foundTokens[0],
              toToken: foundTokens[1],
              amount: amount,
              details: {
                fromTokenName: foundTokens[0],
                toTokenName: foundTokens[1]
              }
            };
          } else {
            // Initialize operation state for incomplete swap request
            const initialData: Partial<OperationState['slots']> = {};
            if (amount > 0) initialData.amount = amount;
            if (foundTokens.length > 0) {
              initialData.fromToken = foundTokens[0];
              initialData.fromTokenName = foundTokens[0];
            }
            if (foundTokens.length > 1) {
              initialData.toToken = foundTokens[1];
              initialData.toTokenName = foundTokens[1];
            }
            
            const newState = initializeOperationState('swap', text, initialData);
            setOperationState(newState);
            
            console.log("Initialized swap operation state:", newState);
            
            const nextQuestion = generateMissingSlotQuestion(newState.action, newState.missingSlots[0], newState);
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            setIsLoading(false);
            return;
          }
        }
        
        // Lending fallback parser
        else if (originalText.includes('emprestar') || originalText.includes('lending') || originalText.includes('lend')) {
          const amount = normalizeNumber(text);
          const token = extractTokenSymbolFromText(text);
          
          if (amount > 0 && token) {
            localCommand = {
              action: 'lending',
              token: token,
              amount: amount,
              details: {
                tokenName: token
              }
            };
          } else {
            // Initialize operation state for incomplete lending request
            const initialData: Partial<OperationState['slots']> = {};
            if (amount > 0) initialData.amount = amount;
            if (token) {
              initialData.token = token;
              initialData.tokenName = token;
            }
            
            const newState = initializeOperationState('lending', text, initialData);
            setOperationState(newState);
            
            const nextQuestion = generateMissingSlotQuestion(newState.action, newState.missingSlots[0], newState);
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            setIsLoading(false);
            return;
          }
        }
        
        // Borrowing fallback parser - improved token extraction order
        else if (originalText.includes('tomar emprestado') || originalText.includes('pegar emprestado') || originalText.includes('borrowing')) {
          const amount = normalizeNumber(text);
          
          // Extract tokens in order: first is what to borrow, second is collateral
          const words = text.split(/\s+/);
          let borrowToken = null;
          let collateralToken = null;
          
          // Look for pattern like "tomar emprestado 1 eth com/usando usdt"
          for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const token = extractTokenSymbolFromText(word);
            if (token) {
              if (!borrowToken) {
                borrowToken = token;
              } else if (!collateralToken && (words[i-1]?.toLowerCase() === 'com' || words[i-1]?.toLowerCase() === 'usando' || words[i-1]?.toLowerCase() === 'with')) {
                collateralToken = token;
              }
            }
          }
          
          if (amount > 0 && borrowToken && collateralToken) {
            localCommand = {
              action: 'borrowing',
              token: borrowToken,
              amount: amount,
              collateral: collateralToken,
              details: {
                tokenName: borrowToken,
                collateralName: collateralToken
              }
            };
          } else {
            // Initialize operation state for incomplete borrowing request
            const initialData: Partial<OperationState['slots']> = {};
            if (amount > 0) initialData.amount = amount;
            if (borrowToken) {
              initialData.token = borrowToken;
              initialData.tokenName = borrowToken;
            }
            if (collateralToken) {
              initialData.collateral = collateralToken;
              initialData.collateralName = collateralToken;
            } else {
              // Default collateral
              initialData.collateral = 'USDT';
              initialData.collateralName = 'USDT';
            }
            
            const newState = initializeOperationState('borrowing', text, initialData);
            setOperationState(newState);
            
            const nextQuestion = generateMissingSlotQuestion(newState.action, newState.missingSlots[0], newState);
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            setIsLoading(false);
            return;
          }
        }
        
        // If we found a local command, process it
        if (localCommand) {
          console.log("Processing local fallback command:", localCommand);
          
          if (localCommand.action === 'borrowing') {
            console.log("Setting pending borrowing intent from fallback:", localCommand);
            setPendingBorrowingIntent(localCommand);
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Vou abrir o diálogo de empréstimo para você configurar os detalhes.",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          } else {
            // Create transaction confirmation for other actions
            const confirmation = createTransactionConfirmation(localCommand);
            console.log("Setting pending confirmation from fallback:", confirmation);
            setPendingConfirmation(confirmation);
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Vou abrir o diálogo de confirmação para você revisar os detalhes da transação.",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          }
        } else {
          // Check if Alfred is asking for collateral amount
          if (responseText.toLowerCase().includes('qual valor') && responseText.toLowerCase().includes('colateral')) {
            // Extract borrowing details from the conversation context
            const borrowToken = extractTokenSymbolFromText(text);
            const borrowAmount = normalizeNumber(text);
            const collateralToken = extractTokenSymbolFromText(text);
            
            if (borrowToken && borrowAmount > 0 && collateralToken) {
              console.log("Setting up borrowing operation context");
              setOperationContext({
                action: 'borrowing',
                slots: {
                  token: borrowToken,
                  amount: borrowAmount,
                  collateral: collateralToken,
                  tokenName: borrowToken,
                  collateralName: collateralToken
                },
                missingSlots: ['collateralAmount'],
                isComplete: false
              });
            }
          }
          
          // Normal text response
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: responseText || 'Posso ajudar com mais alguma coisa?',
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        }
      }
    } catch (error) {
      console.error('Error in Alfred chat:', error);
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
  }, [executeSwap, executeStaking, executeLending, executeBorrowing, operationContext, assets, lendingPositions, borrowingPositions, stakingPositions]);

  const toggleMinimized = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  const clearConfirmation = useCallback(() => {
    console.log("Clearing confirmation state");
    setPendingConfirmation(null);
  }, []);

  const clearOperationContext = useCallback(() => {
    setOperationContext(null);
    setOperationState(null);
  }, []);

  const clearTokenDisambiguation = useCallback(() => {
    setTokenDisambiguation(null);
  }, []);

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    pendingBorrowingIntent,
    operationContext,
    operationState,
    tokenDisambiguation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    clearOperationContext,
    clearTokenDisambiguation,
    setPendingBorrowingIntent,
  };
};

// Helper function to get action description in Portuguese
function getActionDescription(command: any): string {
  switch (command.action) {
    case 'swap':
      return `um swap de ${command.amount} ${command.fromToken} para ${command.toToken}`;
    case 'staking':
      const periodText = command.period ? ` por ${command.period} dias` : '';
      return `staking de ${command.amount} ${command.token}${periodText}`;
    case 'lending':
      return `empréstimo de ${command.amount} ${command.token}`;
    case 'borrowing':
      const collateralText = command.collateral ? ` usando ${command.collateral} como colateral` : '';
      return `empréstimo de ${command.amount} ${command.token}${collateralText}`;
    case 'insurance':
      return `seguro de ${command.amount} ${command.token} contra riscos de ${command.riskType || 'smart contract'}`;
    default:
      return 'uma operação';
  }
}

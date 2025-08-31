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

      // Get proper APY from staking config - use the apy, not period
      const stakingPool = stakingConfig.stakingPools.find(pool => pool.symbol === command.token);
      const apy = stakingPool ? parseFloat(stakingPool.apy.replace('%', '')) : 5.0;

      console.log(`[STAKING] Using APY: ${apy}% for ${command.token}, period: ${command.period || 30} days`);

      // Execute staking with proper APY
      await stake(command.token, command.amount, apy);
      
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
  const [pendingBorrowingIntent, setPendingBorrowingIntent] = useState<any>(null);
  const [tokenDisambiguation, setTokenDisambiguation] = useState<TokenDisambiguation | null>(null);
  const [awaitingSlot, setAwaitingSlot] = useState<{context: OperationContext, question: string, attempts: number} | null>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();
  const { executeTrade } = useTradeActions();

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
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

  // Enhanced number normalization for Portuguese
  const normalizeNumber = (text: string): number => {
    if (!text) return 0;
    
    // Clean the text first - remove spaces and non-numeric chars except periods and commas
    let cleanText = text.trim().replace(/[^\d.,]/g, '');
    
    // Handle edge cases
    if (!cleanText) return 0;
    if (cleanText === '.' || cleanText === ',') return 0;
    
    // Handle Brazilian number format where comma is decimal separator
    // Examples: "1.500,50" -> 1500.50, "0,01" -> 0.01, "123" -> 123
    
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
        // Likely decimal (e.g., "123.45")
        return parseFloat(cleanText) || 0;
      } else {
        // Likely thousands separator (e.g., "1.500")
        return parseFloat(cleanText.replace('.', '')) || 0;
      }
    }
    
    if (commaCount === 1 && periodCount >= 1) {
      // Mixed format like "1.500,50" or "1.234.500,50"
      const lastCommaIndex = cleanText.lastIndexOf(',');
      const beforeDecimal = cleanText.substring(0, lastCommaIndex).replace(/\./g, '');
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

  // Slot-filling helper functions
  const parseTokenAnswer = (text: string): string | null => {
    if (!text) return null;
    
    console.log(`[SLOT] Parsing token answer: "${text}"`);
    
    // Use robust token resolution with fuzzy matching
    const tokenResult = resolveTokenFromText(text);
    
    if (tokenResult.type === 'exact' && tokenResult.symbol) {
      console.log(`[SLOT] Token resolved: ${tokenResult.symbol}`);
      return tokenResult.symbol;
    }
    
    if (tokenResult.type === 'ambiguous' && tokenResult.candidates && tokenResult.candidates.length > 0) {
      console.log(`[SLOT] Ambiguous token candidates found:`, tokenResult.candidates);
      // Set disambiguation state to handle ambiguity
      setTokenDisambiguation({
        type: 'token_disambiguation',
        originalInput: text,
        candidates: tokenResult.candidates,
        contextSlot: awaitingSlot?.context?.missingSlots[0] || 'toToken',
        operationContext: awaitingSlot?.context || undefined
      });
      return null;
    }
    
    console.log(`[SLOT] No token found in: "${text}"`);
    return null;
  };

  const parsePeriodAnswer = (text: string): number | null => {
    if (!text) return null;
    
    console.log(`[SLOT] Parsing period answer: "${text}"`);
    
    // Look for number + days pattern
    const dayPattern = /(\d+)\s*(?:dia|dias|day|days)/i;
    const match = text.match(dayPattern);
    if (match) {
      const days = parseInt(match[1]);
      console.log(`[SLOT] Found period: ${days} days`);
      return days;
    }
    
    // Look for standalone number
    const standalone = normalizeNumber(text);
    if (standalone > 0 && standalone <= 3650) { // Reasonable range for days
      console.log(`[SLOT] Standalone number period: ${standalone} days`);
      return standalone;
    }
    
    console.log(`[SLOT] No valid period found in: "${text}"`);
    return null;
  };

  const detectIncompleteOperation = (text: string): OperationContext | null => {
    const cleaned = text.toLowerCase().trim();
    console.log(`[SLOT] Detecting incomplete operation in: "${text}"`);
    
    // SWAP: patterns like "swap de 100 usdt para" or "trocar 50 btc para" - broader token matching
    const swapPattern = /(?:swap|trocar|converter)\s+(?:de\s+)?([0-9.,]+)\s+([a-z0-9]{2,8})(?:\s+para)?(?:\s+([a-z0-9]{2,8}))?$/i;
    const swapMatch = text.match(swapPattern);
    if (swapMatch) {
      const amount = normalizeNumber(swapMatch[1]);
      const fromToken = swapMatch[2].toUpperCase();
      const toToken = swapMatch[3]?.toUpperCase();
      
      console.log(`[SLOT] Swap detected: ${amount} ${fromToken} -> ${toToken || 'MISSING'}`);
      
      if (amount > 0 && fromToken && !toToken) {
        return {
          action: 'swap',
          slots: {
            fromToken,
            amount,
            fromTokenName: fromToken
          },
          missingSlots: ['toToken'],
          isComplete: false
        };
      }
    }
    
    // STAKING: patterns like "staking de 100 eth", "staking de 100 eth por", "staking de 100 eth por 30 dias" - use robust token resolution
    const stakingPattern = /(?:staking|stake|alocar|aplicar)\s+(?:de\s+)?([0-9.,]+)\s+([a-z0-9]{2,12})(?:\s+(?:por|durante)(?:\s+(\d+)\s*(?:dia|dias)?)?)?/i;
    const stakingMatch = text.match(stakingPattern);
    if (stakingMatch) {
      const amount = normalizeNumber(stakingMatch[1]);
      const rawToken = stakingMatch[2];
      const periodStr = stakingMatch[3];
      const period = periodStr ? parseInt(periodStr) : null;
      
      // Use robust token resolution for proper token normalization
      const tokenResult = resolveTokenFromText(rawToken);
      const token = tokenResult.type === 'exact' ? tokenResult.symbol : rawToken.toUpperCase();
      
      // Check if "por" or "durante" is present but no number follows
      const hasPeriodKeyword = /(?:por|durante)(?:\s*$|\s+[^\d])/i.test(text);
      
      console.log(`[SLOT] Staking detected: ${amount} ${rawToken} -> ${token} for ${period || 'MISSING'} days, hasPeriodKeyword: ${hasPeriodKeyword}`);
      
      if (amount > 0 && token && (!period || hasPeriodKeyword)) {
        return {
          action: 'staking',
          slots: {
            token,
            amount,
            tokenName: token
          },
          missingSlots: ['period'],
          isComplete: false
        };
      }
    }
    
    console.log(`[SLOT] No incomplete operation detected`);
    return null;
  };

  const generateMissingSlotQuestion = (context: OperationContext, attempts: number = 0): string => {
    const missingSlot = context.missingSlots[0]; // Always handle first missing slot
    
    console.log(`[SLOT] Generating question for slot: ${missingSlot}, attempt: ${attempts}`);
    
    switch (missingSlot) {
      case 'toToken':
        if (attempts === 0) {
          return `Para qual moeda deseja trocar os ${context.slots.amount} ${context.slots.fromToken}?`;
        } else {
          return `Para qual criptomoeda você quer converter o ${context.slots.fromToken}? (ex: BTC, ETH, ADA)`;
        }
      
      case 'period':
        if (attempts === 0) {
          return `Por quantos dias deseja fazer o staking?`;
        } else {
          return `Quantos dias para o staking do ${context.slots.token}? (ex: 30, 90, 180)`;
        }
      
      default:
        return `Por favor, forneça mais informações sobre ${missingSlot}.`;
    }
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
      
      // SAFEGUARD: Check if user is starting a new operation while we're awaiting a slot
      const hasNewAction = /\b(swap|trocar|staking|emprestar|emprestimo|tomar emprestado|seguro|converter)\b/i.test(text);
      if (awaitingSlot && hasNewAction) {
        console.log(`[SLOT] Detected new action "${text}" while awaiting slot - clearing awaiting slot state`);
        setAwaitingSlot(null);
        // Continue processing the new action normally below
      }
      
      // PRIORITY 1: Handle slot-filling if we're awaiting a slot response (and no new action detected)
      if (awaitingSlot && !hasNewAction) {
        console.log(`[SLOT] Processing slot response for ${awaitingSlot.context.missingSlots[0]}: "${text}"`);
        
        const missingSlot = awaitingSlot.context.missingSlots[0];
        let slotValue: any = null;
        let success = false;
        
        // Parse the user's answer based on the slot type
        if (missingSlot === 'toToken') {
          slotValue = parseTokenAnswer(text);
          success = !!slotValue;
        } else if (missingSlot === 'period') {
          slotValue = parsePeriodAnswer(text);
          success = !!slotValue;
        }
        
        if (success) {
          console.log(`[SLOT] Successfully parsed ${missingSlot}: ${slotValue}`);
          
          // Update context with the new slot value
          const updatedSlots = {
            ...awaitingSlot.context.slots,
            [missingSlot]: slotValue
          };
          
          // Remove the filled slot from missing slots
          const remainingMissingSlots = awaitingSlot.context.missingSlots.filter(slot => slot !== missingSlot);
          
          // Clear awaiting slot state
          setAwaitingSlot(null);
          
          if (remainingMissingSlots.length === 0) {
            // Operation is complete! Show confirmation dialog
            console.log(`[SLOT] Operation complete, showing confirmation`);
            
            const completeCommand = {
              action: awaitingSlot.context.action,
              ...updatedSlots
            };
            
            const confirmation = createTransactionConfirmation(completeCommand);
            setPendingConfirmation(confirmation);
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Perfeito! Vou abrir o diálogo de confirmação com os detalhes completos.",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          } else {
            // Still have missing slots, continue asking
            console.log(`[SLOT] Still missing slots: ${remainingMissingSlots.join(', ')}`);
            
            const updatedContext = {
              ...awaitingSlot.context,
              slots: updatedSlots,
              missingSlots: remainingMissingSlots
            };
            
            const nextQuestion = generateMissingSlotQuestion(updatedContext, 0);
            setAwaitingSlot({ context: updatedContext, question: nextQuestion, attempts: 0 });
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: nextQuestion,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          }
          
          setIsLoading(false);
          return;
        } else {
          // Failed to parse the slot, try again with more helpful message
          console.log(`[SLOT] Failed to parse ${missingSlot} from: "${text}"`);
          
          const attempts = awaitingSlot.attempts + 1;
          const retryQuestion = generateMissingSlotQuestion(awaitingSlot.context, attempts);
          
          setAwaitingSlot({
            ...awaitingSlot,
            attempts: attempts,
            question: retryQuestion
          });
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: retryQuestion,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
          
          setIsLoading(false);
          return;
        }
      }
      
      // PRIORITY 2: Check for incomplete operations BEFORE calling Alfred service
      const incompleteOp = detectIncompleteOperation(text);
      if (incompleteOp) {
        console.log(`[SLOT] Detected incomplete operation:`, incompleteOp);
        
        // Ask for the missing slot
        const question = generateMissingSlotQuestion(incompleteOp, 0);
        setAwaitingSlot({
          context: incompleteOp,
          question: question,
          attempts: 0
        });
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: question,
          isUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, assistantMessage]);
        
        setIsLoading(false);
        return;
      }
      
      // Handle token disambiguation responses first
      if (tokenDisambiguation) {
        const lowerText = text.toLowerCase().trim();
        
        if (lowerText === 'sim' || lowerText === 'yes') {
          // User confirmed the first candidate
          const selectedToken = tokenDisambiguation.candidates[0].symbol;
          const context = tokenDisambiguation.operationContext;
          
          if (context) {
            // Update the context with the selected token
            const updatedSlots = {
              ...context.slots,
              [tokenDisambiguation.contextSlot]: selectedToken
            };
            
            // Check if this completes the operation
            const remainingMissingSlots = context.missingSlots.filter(slot => slot !== tokenDisambiguation.contextSlot);
            
            if (remainingMissingSlots.length === 0) {
              // Operation complete, create confirmation
              if (context.action === 'borrowing') {
                const borrowingIntent = {
                  action: 'borrowing',
                  token: updatedSlots.token,
                  amount: updatedSlots.amount,
                  collateral: updatedSlots.collateral,
                  details: {
                    tokenName: selectedToken,
                    collateralName: updatedSlots.collateralName
                  }
                };
                setPendingBorrowingIntent(borrowingIntent);
              } else {
                const command = {
                  action: context.action,
                  ...updatedSlots
                };
                const confirmation = createTransactionConfirmation(command);
                setPendingConfirmation(confirmation);
              }
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Perfeito! Vou abrir o diálogo de confirmação com os detalhes.",
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
            } else {
              // Still missing slots, continue operation
              setOperationContext({
                ...context,
                slots: updatedSlots,
                missingSlots: remainingMissingSlots
              });
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: `Entendi, ${selectedToken}. ${remainingMissingSlots[0] === 'collateralAmount' ? 'Qual valor deseja usar como colateral?' : 'Por favor, forneça mais detalhes.'}`,
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
            }
          }
          
          setTokenDisambiguation(null);
          setIsLoading(false);
          return;
        } else if (lowerText === 'não' || lowerText === 'nao' || lowerText === 'no') {
          // User rejected, ask again
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Por favor, especifique qual token você gostaria de usar na operação.",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
          setTokenDisambiguation(null);
          setIsLoading(false);
          return;
        }
        
        // Clear disambiguation if user sends other text
        setTokenDisambiguation(null);
      }
      
      // Clear stale operation context if user starts a new explicit action (reuse the hasNewAction check from above)
      if (hasNewAction && operationContext) {
        console.log("Clearing stale operation context for new action");
        setOperationContext(null);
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
        
        // Local fallback parsers for operations
        let localCommand = null;
        
        // Try to parse from user's original text or response
        const originalText = text.toLowerCase();
        
        // Staking fallback parser - use robust token resolution
        if (originalText.includes('staking') || originalText.includes('stake') || originalText.includes('alocar') || originalText.includes('aplicar')) {
          const amount = normalizeNumber(text);
          
          // Use robust token resolution instead of simple extraction
          const tokenResult = resolveTokenFromText(text);
          const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
          
          const periodMatch = text.match(/(\d+)\s*(dia|day)/i);
          const period = periodMatch ? parseInt(periodMatch[1]) : null;
          
          console.log(`[FALLBACK] Staking parser: amount=${amount}, token=${token}, period=${period}`);
          
          // Only create command if we have ALL required information (amount, token, AND period)
          if (amount > 0 && token && period && period > 0) {
            localCommand = {
              action: 'staking',
              token: token,
              amount: amount,
              period: period,
              details: {
                tokenName: token
              }
            };
          }
          // If missing period, let the slot-filling mechanism handle it
        }
        
        // Swap fallback parser - use robust token resolution
        else if (originalText.includes('swap') || originalText.includes('trocar') || originalText.includes('converter')) {
          const amount = normalizeNumber(text);
          
          // Extract tokens using robust resolution
          const words = text.split(/\s+/);
          const resolvedTokens = [];
          for (const word of words) {
            const tokenResult = resolveTokenFromText(word);
            if (tokenResult.type === 'exact' && tokenResult.symbol) {
              resolvedTokens.push(tokenResult.symbol);
            }
          }
          
          console.log(`[FALLBACK] Swap parser: amount=${amount}, tokens=${resolvedTokens}`);
          
          if (amount > 0 && resolvedTokens.length >= 2) {
            localCommand = {
              action: 'swap',
              fromToken: resolvedTokens[0],
              toToken: resolvedTokens[1],
              amount: amount,
              details: {
                fromTokenName: resolvedTokens[0],
                toTokenName: resolvedTokens[1]
              }
            };
          }
        }
        
        // Lending fallback parser - use robust token resolution
        else if (originalText.includes('emprestar') || originalText.includes('lending') || originalText.includes('lend')) {
          const amount = normalizeNumber(text);
          
          // Use robust token resolution
          const tokenResult = resolveTokenFromText(text);
          const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
          
          console.log(`[FALLBACK] Lending parser: amount=${amount}, token=${token}`);
          
          if (amount > 0 && token) {
            localCommand = {
              action: 'lending',
              token: token,
              amount: amount,
              details: {
                tokenName: token
              }
            };
          }
        }
        
        // Borrowing fallback parser - improved token extraction order
        else if (originalText.includes('tomar emprestado') || originalText.includes('pegar emprestado') || originalText.includes('borrowing')) {
          const amount = normalizeNumber(text);
          
          // Extract tokens in order: first is what to borrow, second is collateral
          const words = text.split(/\s+/);
          let borrowToken = null;
          let collateralToken = null;
          
          // Look for pattern like "tomar emprestado 1 eth com/usando usdt" - use robust token resolution
          for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const tokenResult = resolveTokenFromText(word);
            const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
            
            if (token) {
              if (!borrowToken) {
                borrowToken = token;
              } else if (!collateralToken && (words[i-1]?.toLowerCase() === 'com' || words[i-1]?.toLowerCase() === 'usando' || words[i-1]?.toLowerCase() === 'with')) {
                collateralToken = token;
              }
            }
          }
          
          console.log(`[FALLBACK] Borrowing parser: amount=${amount}, borrowToken=${borrowToken}, collateralToken=${collateralToken}`);
          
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
          } else if (amount > 0 && borrowToken) {
            // Setup context to ask for collateral amount
            console.log("Setting up borrowing operation context from fallback parser");
            setOperationContext({
              action: 'borrowing',
              slots: {
                token: borrowToken,
                amount: amount,
                collateral: collateralToken || 'USDT', // Default collateral
                tokenName: borrowToken,
                collateralName: collateralToken || 'USDT'
              },
              missingSlots: ['collateralAmount'],
              isComplete: false
            });
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: `Qual valor de ${collateralToken || 'USDT'} deseja usar como colateral?`,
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
  }, []);

  const clearTokenDisambiguation = useCallback(() => {
    setTokenDisambiguation(null);
  }, []);

  const clearAwaitingSlot = useCallback(() => {
    setAwaitingSlot(null);
  }, []);

  return {
    messages,
    isLoading,
    isMinimized,
    pendingConfirmation,
    pendingBorrowingIntent,
    operationContext,
    tokenDisambiguation,
    awaitingSlot,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    clearOperationContext,
    clearTokenDisambiguation,
    clearAwaitingSlot,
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

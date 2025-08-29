import { useState, useCallback } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useBorrowing } from '@/hooks/useBorrowing';
import { useWallet } from '@/contexts/WalletContext';
import { validateFinancialBalance } from '@/utils/financialValidation';
import { priceStore } from '@/services/crypto/price/priceStore';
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
  
  // Clean and normalize the text
  const cleaned = stripAccents(text.toLowerCase().trim());
  
  // Remove auxiliary words that might be part of the response
  const auxiliaryWords = [
    'para', 'pra', 'por', 'to', 'em', 'no', 'na', 'ao', 'a', 'de', 'do', 'da', 'dos', 'das',
    'usar', 'usando', 'quero', 'queria', 'gostaria', 'converter', 'trocar', 'moeda', 'token',
    'cripto', 'criptomoeda', 'coin', 'é', 'eh', 'seria', 'vai', 'ser', 'com', 'que', 'o', 'os'
  ];
  
  // Split text into words and filter out auxiliary words
  const words = cleaned.split(/\s+/).filter(word => 
    word.length > 0 && !auxiliaryWords.includes(word)
  );
  
  if (words.length === 0) return null;
  
  // Get available tokens from price store
  const availableTokens = priceStore.prices || [];
  
  // Create token mapping with symbols and names
  const tokenMap = new Map<string, string>();
  
  // Add symbols
  availableTokens.forEach(token => {
    tokenMap.set(token.symbol.toLowerCase(), token.symbol);
  });
  
  // Add full names
  availableTokens.forEach(token => {
    tokenMap.set(token.name.toLowerCase(), token.symbol);
  });
  
  // Add common aliases
  const aliases = {
    'bitcoin': 'BTC',
    'ether': 'ETH',
    'ethereum': 'ETH',
    'ripple': 'XRP',
    'tether': 'USDT',
    'usd': 'USDT',
    'dolar': 'USDT',
    'dollar': 'USDT',
    'dólar': 'USDT',
    'usdc': 'USDC', 
    'usd coin': 'USDC',
    'binance coin': 'BNB',
    'bnb': 'BNB',
    'solana': 'SOL',
    'cardano': 'ADA',
    'polkadot': 'DOT',
    'dogecoin': 'DOGE',
    'doge': 'DOGE',
    'avalanche': 'AVAX',
    'chainlink': 'LINK',
    'uniswap': 'UNI',
    'litecoin': 'LTC',
    'tron': 'TRX',
    'stellar': 'XLM',
    'monero': 'XMR',
    'cosmos': 'ATOM',
    'aave': 'AAVE',
    'polygon': 'MATIC',
    'matic': 'MATIC',
    'binance': 'BNB'
  };
  
  Object.entries(aliases).forEach(([alias, symbol]) => {
    tokenMap.set(alias, symbol);
  });
  
  // Strategy 1: Check if any single word matches a known token
  for (const word of words) {
    if (tokenMap.has(word)) {
      return tokenMap.get(word)!;
    }
  }
  
  // Strategy 2: Check if combination of words matches (for multi-word names like "binance coin")
  if (words.length > 1) {
    const combined = words.join(' ');
    if (tokenMap.has(combined)) {
      return tokenMap.get(combined)!;
    }
    
    // Try pairs of words
    for (let i = 0; i < words.length - 1; i++) {
      const pair = `${words[i]} ${words[i + 1]}`;
      if (tokenMap.has(pair)) {
        return tokenMap.get(pair)!;
      }
    }
  }
  
  // Strategy 3: Partial matching for symbols (if text contains a known symbol)
  for (const word of words) {
    for (const [key, symbol] of tokenMap.entries()) {
      if (key.length <= 5 && word.includes(key) && key.length > 2) { // Only for symbols, not full names
        return symbol;
      }
    }
  }
  
  return null;
};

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

interface TokenDisambiguation {
  type: 'token_disambiguation';
  originalInput: string;
  candidates: Array<{ symbol: string; similarity: number }>;
  contextSlot: string; // Which slot needs the token (e.g., 'fromToken', 'toToken', 'token', 'collateral')
  operationContext?: OperationContext; // The operation waiting for token resolution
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
  const [pendingBorrowingIntent, setPendingBorrowingIntent] = useState<any>(null);
  const [tokenDisambiguation, setTokenDisambiguation] = useState<TokenDisambiguation | null>(null);
  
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

  // ENHANCED utility function to normalize PT-BR numbers
  const normalizeNumber = (text: string): number => {
    if (!text) return 0;
    
    // Clean the text first - remove spaces and non-numeric chars except periods and commas
    let cleanText = text.trim().replace(/[^\d.,]/g, '');
    
    // Handle edge cases
    if (!cleanText) return 0;
    if (cleanText === '.' || cleanText === ',') return 0;
    
    // Count periods and commas to determine format
    const periodCount = (cleanText.match(/\./g) || []).length;
    const commaCount = (cleanText.match(/,/g) || []).length;
    
    // If no separators, it's a simple integer
    if (periodCount === 0 && commaCount === 0) {
      return parseFloat(cleanText) || 0;
    }
    
    // If only one separator
    if (periodCount + commaCount === 1) {
      if (commaCount === 1) {
        // Single comma - likely decimal separator: "0,01" -> "0.01"
        const lastCommaIndex = cleanText.lastIndexOf(',');
        const afterComma = cleanText.substring(lastCommaIndex + 1);
        
        // If 1-2 digits after comma, it's decimal separator
        if (afterComma.length <= 2) {
          return parseFloat(cleanText.replace(',', '.')) || 0;
        } else {
          // More than 2 digits, might be thousands: "1,234" -> "1234"
          return parseFloat(cleanText.replace(',', '')) || 0;
        }
      } else {
        // Single period - could be decimal or thousands
        const lastPeriodIndex = cleanText.lastIndexOf('.');
        const afterPeriod = cleanText.substring(lastPeriodIndex + 1);
        
        // If 1-2 digits after period, it's decimal separator
        if (afterPeriod.length <= 2) {
          return parseFloat(cleanText) || 0;
        } else {
          // More than 2 digits, it's thousands: "10.000" -> "10000"
          return parseFloat(cleanText.replace(/\./g, '')) || 0;
        }
      }
    }
    
    // Multiple separators - use Brazilian convention
    // Last separator is decimal, others are thousands
    const lastCommaIndex = cleanText.lastIndexOf(',');
    const lastPeriodIndex = cleanText.lastIndexOf('.');
    
    if (lastCommaIndex > lastPeriodIndex) {
      // Comma is the decimal separator: "1.234.567,89" -> "1234567.89"
      const beforeDecimal = cleanText.substring(0, lastCommaIndex).replace(/[.,]/g, '');
      const afterDecimal = cleanText.substring(lastCommaIndex + 1);
      return parseFloat(`${beforeDecimal}.${afterDecimal}`) || 0;
    } else {
      // Period is the decimal separator: "1,234,567.89" -> "1234567.89" (less common in PT-BR)
      const beforeDecimal = cleanText.substring(0, lastPeriodIndex).replace(/[.,]/g, '');
      const afterDecimal = cleanText.substring(lastPeriodIndex + 1);
      return parseFloat(`${beforeDecimal}.${afterDecimal}`) || 0;
    }
  };

  // Deterministic parser for operations - extracts details from Portuguese commands
  const parseOperationFromText = (text: string): any | null => {
    const lowerText = text.toLowerCase().trim();
    
    // Borrowing patterns (tomar emprestado = borrow)
    const borrowingPatterns = [
      // "pegar emprestado 5 sol usando xrp" / "tomar emprestado 2 SOL com USDT" - with collateral connectors
      /(?:tomar emprestado|pegar emprestado|pedir emprestado)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:usando|com|como garantia|como colateral|em garantia)\s+([a-z]{2,10})/i,
      // "tomar emprestado 2 SOL com 1000 USDT" - with collateral amount
      /(?:tomar emprestado|pegar emprestado|pedir emprestado)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:usando|com|como garantia|como colateral)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})/i,
      // "tomar emprestado 2 SOL" - simple borrowing
      /(?:tomar emprestado|pegar emprestado|pedir emprestado)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})/i,
      // "emprestimo de USDT" - incomplete borrowing (borrowing intent)
      /(?:emprestimo de|empréstimo de)\s+([a-z]{2,10})/i,
    ];
    
    for (const pattern of borrowingPatterns) {
      const match = text.match(pattern);
      if (match) {
        if (match[4]) {
          // Pattern with collateral amount: "tomar emprestado 2 SOL com 1000 USDT"
          return {
            action: 'borrowing',
            token: match[2].toUpperCase(),
            amount: normalizeNumber(match[1]),
            collateral: match[4].toUpperCase(),
            collateralAmount: normalizeNumber(match[3])
          };
        } else if (match[3]) {
          // Pattern without collateral amount: "tomar emprestado 2 SOL usando USDT"
          return {
            action: 'borrowing',
            token: match[2].toUpperCase(),
            amount: normalizeNumber(match[1]),
            collateral: match[3].toUpperCase()
          };
        } else if (match[1] && match[2]) {
          // Simple borrowing pattern: "tomar emprestado 2 SOL"
          return {
            action: 'borrowing',
            token: match[2].toUpperCase(),
            amount: normalizeNumber(match[1])
          };
        } else if (match[1] && !match[2]) {
          // Incomplete borrowing: "emprestimo de USDT"
          return {
            action: 'borrowing',
            token: match[1].toUpperCase()
          };
        }
      }
    }
    
    // Staking patterns
    const stakingPatterns = [
      // "staking 1000 USDT por 30 dias"
      /(?:staking|stake)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+por\s+(\d+)\s*(?:dias?|day)/i,
      // "staking 1000 USDT"
      /(?:staking|stake)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})/i,
      // "fazer staking de 1000 USDT por 30 dias"
      /(?:fazer staking de|alocar)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+por\s+(\d+)\s*(?:dias?|day)/i,
    ];
    
    for (const pattern of stakingPatterns) {
      const match = text.match(pattern);
      if (match) {
        const result: any = {
          action: 'staking',
          token: match[2].toUpperCase(),
          amount: normalizeNumber(match[1])
        };
        if (match[3]) {
          result.period = match[3];
        }
        return result;
      }
    }
    
    // Swap patterns - COMPLETE operations with ENHANCED "de" support
    const swapCompletePatterns = [
      // "swap de 100 USDT para SOL" - WITH "de"
      /(?:swap|trocar|converter)\s+de\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:para|por|to)\s+([a-z]{2,10})/i,
      // "swap 100 USDT para SOL" - WITHOUT "de"
      /(?:swap|trocar|converter)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:para|por|to)\s+([a-z]{2,10})/i,
      // "trocar 100 USDT por SOL"
      /(?:trocar|converter)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+por\s+([a-z]{2,10})/i,
    ];
    
    for (const pattern of swapCompletePatterns) {
      const match = text.match(pattern);
      if (match) {
        return {
          action: 'swap',
          fromToken: match[2].toUpperCase(),
          toToken: match[3].toUpperCase(),
          amount: normalizeNumber(match[1])
        };
      }
    }
    
    // Swap patterns - INCOMPLETE operations (NEW!)
    const swapIncompletePatterns = [
      // "swap de 1000 USDT para" - missing toToken
      /(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:para|por|to)\s*$/i,
      // "swap 1000 USDT para" - missing toToken (without "de")
      /(?:swap|trocar|converter)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s+(?:para|por|to)\s*$/i,
      // "swap de 1000 USDT" - missing "para" and toToken
      /(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})\s*$/i,
      // "swap de 1000" - missing token and toToken
      /(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*$/i,
    ];
    
    for (const pattern of swapIncompletePatterns) {
      const match = text.match(pattern);
      if (match) {
        const result: any = {
          action: 'swap',
          amount: normalizeNumber(match[1])
        };
        
        // Check if we have a token in the match
        if (match[2]) {
          result.fromToken = match[2].toUpperCase();
        }
        
        return result;
      }
    }
    
    // Lending patterns (emprestar = lend)
    const lendingPatterns = [
      // "emprestar 1000 USDT"
      /(?:emprestar|depositar|fornecer liquidez de)\s+(\d+(?:[.,]\d+)?)\s+([a-z]{2,10})/i,
      // "quero emprestar usdt" - incomplete
      /(?:quero emprestar|vou emprestar|depositar)\s+([a-z]{2,10})/i,
      // "emprestar 1000" - missing token
      /(?:emprestar|depositar)\s+(\d+(?:[.,]\d+)?)\s*$/i,
    ];
    
    for (const pattern of lendingPatterns) {
      const match = text.match(pattern);
      if (match) {
        if (match[1] && match[2]) {
          // Complete lending: "emprestar 1000 USDT"
          return {
            action: 'lending',
            token: match[2].toUpperCase(),
            amount: normalizeNumber(match[1])
          };
        } else if (match[1] && !match[2]) {
          // Incomplete lending with amount: "emprestar 1000" or token only: "quero emprestar usdt"
          const token = extractTokenSymbolFromText(text);
          if (token) {
            return {
              action: 'lending',
              token: token
            };
          } else if (/^\d+/.test(match[1])) {
            return {
              action: 'lending',
              amount: normalizeNumber(match[1])
            };
          }
        }
      }
    }
    
    return null;
  };

  // Helper functions for operation context management
  const detectOperation = (text: string): string | null => {
    const lowerText = text.toLowerCase();
    
    // First try deterministic parsing
    const parsed = parseOperationFromText(text);
    if (parsed) {
      return parsed.action;
    }
    
    // Fallback to keyword detection with IMPROVED precision
    
    // Borrowing operations (pegar emprestado, tomar emprestado)
    if (lowerText.includes('tomar emprestado') || lowerText.includes('pegar emprestado') || 
        lowerText.includes('pedir emprestado') || lowerText.includes('alavancar') || 
        lowerText.includes('solicitar empréstimo') || lowerText.includes('emprestimo de') ||
        lowerText.includes('empréstimo de')) {
      return 'borrowing';
    }
    
    // Lending operations (emprestar - but not when it's "tomar emprestado")
    if ((lowerText.includes('emprestar') && !lowerText.includes('tomar emprestado') && !lowerText.includes('pegar emprestado')) || 
        lowerText.includes('fornecer liquidez') || lowerText.includes('depositar para render')) {
      return 'lending';
    }
    
    // Swap operations
    if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter')) {
      return 'swap';
    }
    
    // Staking operations
    if (lowerText.includes('staking') || lowerText.includes('stake') || lowerText.includes('travar') || 
        lowerText.includes('alocar') || lowerText.includes('fazer staking')) {
      return 'staking';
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
    
    // Always accept cancellation commands
    const isCancel = lowerText === 'cancelar' || lowerText === 'parar' || lowerText === 'cancel' || lowerText === 'não' || lowerText === 'no';
    if (isCancel) return true;
    
    // If there are missing slots, check if this could be filling one of them
    if (operationContext.missingSlots.length > 0) {
      const currentSlot = operationContext.missingSlots[0];
      
      // Token responses (for collateral, toToken, fromToken, token)
      if (['collateral', 'toToken', 'fromToken', 'token'].includes(currentSlot)) {
        // Use token normalizer to check if this text contains a valid token
        const extractedToken = extractTokenSymbolFromText(text);
        if (extractedToken) return true;
        
        // Fallback to simple token regex for backwards compatibility
        const isSimpleToken = /^[a-z]{2,10}$/i.test(text.trim());
        if (isSimpleToken) return true;
      }
      
      // Number responses (for amount, period, collateralAmount)
      if (['amount', 'period', 'collateralAmount'].includes(currentSlot)) {
        const isSimpleNumber = /^\d+([.,]\d+)?(\s*(dias?|day|hours?|hora))?$/i.test(text.trim());
        if (isSimpleNumber) return true;
      }
      
      // Generic slot filling - if it's a short response (3-20 chars), consider it contextual
      if (text.trim().length >= 1 && text.trim().length <= 20) {
        // Avoid treating common phrases as contextual
        const commonPhrases = ['como está', 'status', 'ok', 'sim', 'yes', 'obrigado', 'tchau', 'oi', 'olá'];
        const isCommonPhrase = commonPhrases.some(phrase => lowerText.includes(phrase));
        if (!isCommonPhrase) return true;
      }
    }
    
    return false;
  };

  const processContextualResponse = (text: string): string => {
    if (!operationContext) return text;
    
    const lowerText = text.toLowerCase().trim();
    
    // Handle cancellation
    if (lowerText === 'cancelar' || lowerText === 'parar' || lowerText === 'cancel') {
      setOperationContext(null);
      return 'OPERATION_CANCELLED';
    }
    
    // Process response - IMPROVED: Fill ANY recognizable missing slot, including multi-slot filling
    if (operationContext.missingSlots.length > 0) {
      const newSlots = { ...operationContext.slots };
      let slotsFilledThisRound = 0;
      
      // ENHANCED Multi-slot filling for swaps - detect "X para Y" and "de X para Y" patterns
      if (operationContext.action === 'swap') {
        // Pattern 1: "de X para Y" (with "de")
        const swapPatternWithDe = /(?:de\s+)?([a-z]{2,10})\s+(?:para|por|to|->)\s+([a-z]{2,10})/i;
        // Pattern 2: Simple "X para Y" (without "de")
        const swapPatternSimple = /([a-z]{2,10})\s+(?:para|por|to|->)\s+([a-z]{2,10})/i;
        
        const swapMatch = text.match(swapPatternWithDe) || text.match(swapPatternSimple);
        
        if (swapMatch) {
          const fromToken = extractTokenSymbolFromText(swapMatch[1]) || swapMatch[1].toUpperCase();
          const toToken = extractTokenSymbolFromText(swapMatch[2]) || swapMatch[2].toUpperCase();
          
          if (operationContext.missingSlots.includes('fromToken') && !newSlots.fromToken) {
            newSlots.fromToken = fromToken;
            slotsFilledThisRound++;
          }
          if (operationContext.missingSlots.includes('toToken') && !newSlots.toToken) {
            newSlots.toToken = toToken;
            slotsFilledThisRound++;
          }
        }
      }
      
      // ENHANCED Multi-slot filling for borrowing - detect "usando X" patterns
      if (operationContext.action === 'borrowing') {
        const collateralPattern = /(?:usando|com|como garantia|como colateral|em garantia)\s+(?:(\d+(?:[.,]\d+)?)\s+)?([a-z]{2,10})/i;
        const collateralMatch = text.match(collateralPattern);
        
        if (collateralMatch) {
          const collateralToken = extractTokenSymbolFromText(collateralMatch[2]) || collateralMatch[2].toUpperCase();
          
          if (operationContext.missingSlots.includes('collateral') && !newSlots.collateral) {
            newSlots.collateral = collateralToken;
            slotsFilledThisRound++;
          }
          
          if (collateralMatch[1] && operationContext.missingSlots.includes('collateralAmount') && !newSlots.collateralAmount) {
            newSlots.collateralAmount = normalizeNumber(collateralMatch[1]);
            slotsFilledThisRound++;
          }
        }
      }
      
      // General extraction (if no specific patterns matched)
      if (slotsFilledThisRound === 0) {
        const currentSlot = operationContext.missingSlots[0];
        
        // Fill token slots using enhanced token resolution
        if (['collateral', 'toToken', 'fromToken', 'token'].includes(currentSlot)) {
          const tokenResolution = resolveTokenInContext(text, currentSlot, operationContext);
          
          if (tokenResolution.resolved && tokenResolution.symbol) {
            newSlots[currentSlot] = tokenResolution.symbol;
            slotsFilledThisRound++;
          } else if (tokenResolution.needsDisambiguation) {
            // Token disambiguation will be handled by the resolver
            return 'TOKEN_DISAMBIGUATION_NEEDED';
          } else if (tokenResolution.needsClarification) {
            const result = resolveTokenFromText(text);
            const clarificationMessage = generateUnknownTokenMessage(result);
            return clarificationMessage;
          }
        }
        
        // Fill amount slots
        else if (['amount', 'collateralAmount'].includes(currentSlot)) {
          const extractedAmount = /(\d+(?:[.,]\d+)?)/.exec(text);
          if (extractedAmount) {
            newSlots[currentSlot] = normalizeNumber(extractedAmount[1]);
            slotsFilledThisRound++;
          }
        }
        
        // Fill period slots
        else if (currentSlot === 'period') {
          const extractedPeriod = /(\d+)\s*(?:dias?|day)/.exec(text);
          if (extractedPeriod) {
            newSlots.period = extractedPeriod[1];
            slotsFilledThisRound++;
          }
        }
      }
        if (extractedToken) {
          for (const slot of ['toToken', 'fromToken', 'token', 'collateral']) {
            if (operationContext.missingSlots.includes(slot) && !newSlots[slot]) {
              newSlots[slot] = extractedToken;
              slotsFilledThisRound++;
              break; // Fill only one token slot per response to avoid confusion
            }
          }
        }
        
        // Fill amount if we found a number and amount is missing
        if (extractedAmount && operationContext.missingSlots.includes('amount') && !newSlots.amount) {
          newSlots.amount = normalizeNumber(extractedAmount[1]);
          slotsFilledThisRound++;
        }
        
        // Fill period if we found days and period is missing
        if (extractedPeriod && operationContext.missingSlots.includes('period') && !newSlots.period) {
          newSlots.period = extractedPeriod[1];
          slotsFilledThisRound++;
        }
      }
      
      // If no intelligent extraction worked, try to fill the first missing slot with the raw input
      if (slotsFilledThisRound === 0) {
        const currentSlot = operationContext.missingSlots[0];
        
        // Handle token slots with enhanced error checking
        if (['toToken', 'fromToken', 'token', 'collateral'].includes(currentSlot)) {
          // Try direct token matching first
          const extractedToken = extractTokenSymbolFromText(text);
          if (extractedToken) {
            newSlots[currentSlot] = extractedToken;
            slotsFilledThisRound++;
          } else {
            // Fallback for simple token patterns
            const isSimpleToken = /^[a-z]{2,10}$/i.test(text.trim());
            if (isSimpleToken) {
              newSlots[currentSlot] = text.trim().toUpperCase();
              slotsFilledThisRound++;
            } else {
              // Token not recognized - ask for clarification
              const botMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: 'Não reconheci essa moeda. Por favor, informe o símbolo (ex.: BTC) ou nome (ex.: Bitcoin) de uma moeda válida.',
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, botMessage]);
              return 'TOKEN_NOT_RECOGNIZED';
            }
          }
        } else if (currentSlot === 'period' && /^\d+/.test(text.trim())) {
          newSlots.period = text.trim().match(/^\d+/)[0];
          slotsFilledThisRound++;
        } else if (['amount', 'collateralAmount'].includes(currentSlot) && /^\d+([.,]\d+)?/.test(text.trim())) {
          newSlots[currentSlot] = normalizeNumber(text.trim());
          slotsFilledThisRound++;
        } else {
          // Generic slot filling with normalization for numbers
          if (/^\d+([.,]\d+)?/.test(text.trim())) {
            newSlots[currentSlot] = normalizeNumber(text.trim());
            slotsFilledThisRound++;
          } else {
            newSlots[currentSlot] = text.trim().toUpperCase();
            slotsFilledThisRound++;
          }
        }
      }
      
      // Update context - remove filled slots from missing slots
      const updatedMissingSlots = operationContext.missingSlots.filter(slot => !newSlots[slot]);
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
      // ENHANCED: Always clear context when a new explicit operation is detected via deterministic parsing
      // This prevents context bleeding from previous operations
      const parsedOperation = parseOperationFromText(text);
      if (parsedOperation) {
        console.log("Deterministic parsing found operation:", parsedOperation);
        
        // CRITICAL: Clear any existing operation context immediately when we detect a new explicit operation
        if (operationContext) {
          console.log("Clearing previous operation context due to new explicit operation");
          setOperationContext(null);
        }
        
        // Check if operation is complete
        const missingSlots = [];
        
        if (parsedOperation.action === 'swap') {
          if (!parsedOperation.fromToken) missingSlots.push('fromToken');
          if (!parsedOperation.toToken) missingSlots.push('toToken');
          if (!parsedOperation.amount) missingSlots.push('amount');
        } else if (parsedOperation.action === 'staking') {
          if (!parsedOperation.token) missingSlots.push('token');
          if (!parsedOperation.amount) missingSlots.push('amount');
          if (!parsedOperation.period) missingSlots.push('period');
        } else if (parsedOperation.action === 'lending') {
          if (!parsedOperation.token) missingSlots.push('token');
          if (!parsedOperation.amount) missingSlots.push('amount');
        } else if (parsedOperation.action === 'borrowing') {
          if (!parsedOperation.token) missingSlots.push('token');
          if (!parsedOperation.amount) missingSlots.push('amount');
          if (!parsedOperation.collateral) missingSlots.push('collateral');
        }
        
        if (missingSlots.length > 0) {
          // Set operation context for incomplete operations
          setOperationContext({
            action: parsedOperation.action,
            slots: parsedOperation,
            missingSlots,
            isComplete: false
          });
          
          // Ask for the first missing information
          let questionText = '';
          switch (missingSlots[0]) {
            case 'fromToken':
              questionText = 'De qual moeda deseja fazer o swap?';
              break;
            case 'toToken':
              questionText = 'Para qual moeda deseja trocar?';
              break;
            case 'period':
              questionText = 'Por quantos dias deseja manter em staking?';
              break;
            case 'collateral':
              questionText = 'Qual token deseja usar como colateral?';
              break;
            case 'amount':
              if (parsedOperation.action === 'staking') {
                questionText = 'Qual valor deseja fazer staking?';
              } else if (parsedOperation.action === 'lending') {
                questionText = 'Qual valor deseja emprestar?';
              } else if (parsedOperation.action === 'borrowing') {
                questionText = 'Qual quantidade deseja pegar emprestado?';
              } else if (parsedOperation.action === 'swap') {
                questionText = 'Qual valor deseja trocar?';
              } else {
                questionText = 'Qual valor deseja para esta operação?';
              }
              break;
            case 'token':
              if (parsedOperation.action === 'staking') {
                questionText = 'Qual token deseja fazer staking?';
              } else if (parsedOperation.action === 'lending') {
                questionText = 'Qual token deseja emprestar?';
              } else if (parsedOperation.action === 'borrowing') {
                questionText = 'Qual token deseja pegar emprestado?';
              } else {
                questionText = 'Qual token deseja usar?';
              }
              break;
            case 'collateralAmount':
              questionText = 'Qual quantidade de colateral deseja usar?';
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
          setIsLoading(false);
          return;
        } else {
          // Operation is complete - handle directly
          if (parsedOperation.action === 'borrowing') {
            setPendingBorrowingIntent(parsedOperation);
          } else if (parsedOperation.action !== 'insurance') {
            const confirmation = createTransactionConfirmation(parsedOperation);
            setPendingConfirmation(confirmation);
          }
          
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `Entendi! Você quer fazer ${getActionDescription(parsedOperation)}. ${parsedOperation.action === 'borrowing' ? 'Vou abrir o diálogo de confirmação para você.' : parsedOperation.action === 'insurance' ? 'Redirecionando para a página de seguros...' : 'Clique em confirmar para prosseguir.'}`,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsLoading(false);
          return;
        }
      }

      // Check if this is a token disambiguation response
      if (tokenDisambiguation && tokenDisambiguation.candidates.some(c => 
          text.toLowerCase().includes(c.symbol.toLowerCase()) || 
          text.toLowerCase() === c.symbol.toLowerCase()
      )) {
        // Find the selected token
        const selectedCandidate = tokenDisambiguation.candidates.find(c => 
          text.toLowerCase().includes(c.symbol.toLowerCase()) || 
          text.toLowerCase() === c.symbol.toLowerCase()
        );
        
        if (selectedCandidate && tokenDisambiguation.operationContext) {
          // Update the operation context with the resolved token
          const updatedSlots = { 
            ...tokenDisambiguation.operationContext.slots,
            [tokenDisambiguation.contextSlot]: selectedCandidate.symbol
          };
          
          const updatedMissingSlots = tokenDisambiguation.operationContext.missingSlots.filter(
            slot => slot !== tokenDisambiguation.contextSlot
          );
          
          const updatedContext = {
            ...tokenDisambiguation.operationContext,
            slots: updatedSlots,
            missingSlots: updatedMissingSlots,
            isComplete: updatedMissingSlots.length === 0
          };
          
          setOperationContext(updatedContext);
          setTokenDisambiguation(null);
          
          if (updatedContext.isComplete) {
            // Operation completed, create confirmation
            if (updatedContext.action === 'borrowing') {
              setPendingBorrowingIntent(updatedContext.slots);
            } else {
              const confirmation = createTransactionConfirmation(updatedContext.slots);
              setPendingConfirmation(confirmation);
            }
            
            const botMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: `Perfeito! ${selectedCandidate.symbol} selecionado. Agora tenho todas as informações para ${getActionDescription(updatedContext.slots)}. Clique em confirmar para prosseguir.`,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          } else {
            // Still missing slots, ask for next
            let questionText = '';
            const nextSlot = updatedMissingSlots[0];
            
            switch (nextSlot) {
              case 'fromToken':
                questionText = 'De qual moeda deseja fazer o swap?';
                break;
              case 'toToken':
                questionText = 'Para qual moeda deseja trocar?';
                break;
              case 'amount':
                questionText = 'Qual valor para esta operação?';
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
              text: `${selectedCandidate.symbol} selecionado! ${questionText}`,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          }
          
          setIsLoading(false);
          return;
        }
      }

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
        
        if (processedText === 'TOKEN_DISAMBIGUATION_NEEDED') {
          // Disambiguation dialog is handled by tokenDisambiguation state
          if (tokenDisambiguation) {
            const clarificationMessage = generateTokenClarificationMessage({
              type: 'ambiguous',
              originalInput: tokenDisambiguation.originalInput,
              candidates: tokenDisambiguation.candidates
            });
            
            const botMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: clarificationMessage,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
          }
          setIsLoading(false);
          return;
        }
        
        if (typeof processedText === 'string' && processedText.includes('Não consegui identificar')) {
          // Token clarification message already sent by processContextualResponse
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: processedText,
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
          if (parsedCommand.action === 'borrowing') {
            setPendingBorrowingIntent(parsedCommand);
          } else if (parsedCommand.action !== 'insurance') {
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
            case 'fromToken':
              questionText = 'De qual moeda deseja fazer o swap?';
              break;
            case 'toToken':
              questionText = 'Para qual moeda deseja trocar?';
              break;
            case 'period':
              questionText = 'Por quantos dias deseja manter em staking?';
              break;
            case 'collateral':
              questionText = 'Qual token deseja usar como colateral?';
              break;
            case 'amount':
              if (operationContext?.action === 'staking') {
                questionText = 'Qual valor deseja fazer staking?';
              } else if (operationContext?.action === 'lending') {
                questionText = 'Qual valor deseja emprestar?';
              } else if (operationContext?.action === 'borrowing') {
                questionText = 'Qual quantidade deseja pegar emprestado?';
              } else if (operationContext?.action === 'swap') {
                questionText = 'Qual valor deseja trocar?';
              } else {
                questionText = 'Qual valor deseja para esta operação?';
              }
              break;
            case 'token':
              if (operationContext?.action === 'staking') {
                questionText = 'Qual token deseja fazer staking?';
              } else if (operationContext?.action === 'lending') {
                questionText = 'Qual token deseja emprestar?';
              } else if (operationContext?.action === 'borrowing') {
                questionText = 'Qual token deseja pegar emprestado?';
              } else {
                questionText = 'Qual token deseja usar?';
              }
              break;
            case 'collateralAmount':
              questionText = 'Qual quantidade de colateral deseja usar?';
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
        
        // NEW: Seeding context when operation is detected but parser didn't complete it
        // Try to extract partial information we can understand even if the parser missed it
        const partialSlots: any = {};
        const missingSlots: string[] = [];
        
        // Extract amount if present
        const amountMatch = /(\d+(?:[.,]\d+)?)/.exec(text);
        if (amountMatch) {
          partialSlots.amount = normalizeNumber(amountMatch[1]);
        } else if (['swap', 'staking', 'lending', 'borrowing'].includes(detectedOperation)) {
          missingSlots.push('amount');
        }
        
        // Extract token if present using enhanced resolution
        const tokenResult = resolveTokenFromText(text);
        if (tokenResult.type === 'exact' && tokenResult.symbol) {
          partialSlots.token = tokenResult.symbol;
        } else if (tokenResult.type === 'ambiguous') {
          // Handle token ambiguity for detected operations
          setTokenDisambiguation({
            type: 'token_disambiguation',
            originalInput: tokenResult.originalInput!,
            candidates: tokenResult.candidates!,
            contextSlot: 'token',
            operationContext: {
              action: detectedOperation,
              slots: partialSlots,
              missingSlots: ['token'],
              isComplete: false
            }
          });
          
          const clarificationMessage = generateTokenClarificationMessage(tokenResult);
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: clarificationMessage,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          setIsLoading(false);
          return;
        } else if (['staking', 'lending', 'borrowing'].includes(detectedOperation)) {
          missingSlots.push('token');
        }
        
        // Operation-specific seeding
        if (detectedOperation === 'swap') {
          if (!partialSlots.token) {
            missingSlots.push('fromToken');
          } else {
            partialSlots.fromToken = partialSlots.token;
            delete partialSlots.token;
          }
          missingSlots.push('toToken');
        } else if (detectedOperation === 'staking') {
          if (!missingSlots.includes('amount')) {
            missingSlots.push('period');
          }
        } else if (detectedOperation === 'borrowing') {
          if (!missingSlots.includes('token') && !missingSlots.includes('amount')) {
            missingSlots.push('collateral');
          }
        }
        
        // If we have any missing slots, seed the context instead of going to LLM
        if (missingSlots.length > 0) {
          setOperationContext({
            action: detectedOperation,
            slots: partialSlots,
            missingSlots,
            isComplete: false
          });
          
          // Ask the first missing question directly
          let questionText = '';
          switch (missingSlots[0]) {
            case 'fromToken':
              questionText = 'De qual moeda deseja fazer o swap?';
              break;
            case 'toToken':
              questionText = 'Para qual moeda deseja trocar?';
              break;
            case 'amount':
              if (detectedOperation === 'staking') {
                questionText = 'Qual valor deseja fazer staking?';
              } else if (detectedOperation === 'lending') {
                questionText = 'Qual valor deseja emprestar?';
              } else if (detectedOperation === 'borrowing') {
                questionText = 'Qual quantidade deseja pegar emprestado?';
              } else if (detectedOperation === 'swap') {
                questionText = 'Qual valor deseja trocar?';
              } else {
                questionText = 'Qual valor deseja para esta operação?';
              }
              break;
            case 'token':
              if (detectedOperation === 'staking') {
                questionText = 'Qual token deseja fazer staking?';
              } else if (detectedOperation === 'lending') {
                questionText = 'Qual token deseja emprestar?';
              } else if (detectedOperation === 'borrowing') {
                questionText = 'Qual token deseja pegar emprestado?';
              } else {
                questionText = 'Qual token deseja usar?';
              }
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
          setIsLoading(false);
          return;
        }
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
              case 'fromToken':
                questionText = 'De qual moeda deseja fazer o swap?';
                break;
              case 'toToken':
                questionText = 'Para qual moeda deseja trocar?';
                break;
              case 'period':
                questionText = 'Por quantos dias deseja manter em staking?';
                break;
              case 'collateral':
                questionText = 'Qual token deseja usar como colateral?';
                break;
              case 'amount':
                if (parsedCommand.action === 'staking') {
                  questionText = 'Qual valor deseja fazer staking?';
                } else if (parsedCommand.action === 'lending') {
                  questionText = 'Qual valor deseja emprestar?';
                } else if (parsedCommand.action === 'borrowing') {
                  questionText = 'Qual quantidade deseja pegar emprestado?';
                } else if (parsedCommand.action === 'swap') {
                  questionText = 'Qual valor deseja trocar?';
                } else {
                  questionText = 'Qual valor deseja para esta operação?';
                }
                break;
              case 'token':
                if (parsedCommand.action === 'staking') {
                  questionText = 'Qual token deseja fazer staking?';
                } else if (parsedCommand.action === 'lending') {
                  questionText = 'Qual token deseja emprestar?';
                } else if (parsedCommand.action === 'borrowing') {
                  questionText = 'Qual token deseja pegar emprestado?';
                } else {
                  questionText = 'Qual token deseja usar?';
                }
                break;
              case 'collateralAmount':
                questionText = 'Qual quantidade de colateral deseja usar?';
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
            if (parsedCommand.action === 'borrowing') {
              setPendingBorrowingIntent(parsedCommand);
            } else if (parsedCommand.action !== 'insurance') {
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
          // It's a regular text response - sanitize language and display
          let sanitizedReply = response.reply;
          
          // Replace problematic language
          sanitizedReply = sanitizedReply.replace(/\bapostar\b/gi, 'fazer staking');
          sanitizedReply = sanitizedReply.replace(/\baposta\b/gi, 'staking');
          sanitizedReply = sanitizedReply.replace(/\bpara que operação\b/gi, 'qual operação específica');
          sanitizedReply = sanitizedReply.replace(/\boperação deseja usar\b/gi, 'tipo de operação deseja fazer');
          
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: sanitizedReply,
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
    pendingBorrowingIntent,
    operationContext,
    tokenDisambiguation,
    sendMessage,
    toggleMinimized,
    clearConfirmation,
    clearOperationContext,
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
    default:
      return 'uma operação';
  }
}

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
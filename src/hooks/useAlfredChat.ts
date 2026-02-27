import { useState, useCallback, useRef, useEffect } from 'react';
import { queryAlfred, streamAlfred, createSession, loadSessionMessages, type ChatMessage } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useWallet } from '@/contexts/WalletContext';
import { useAuth } from '@/contexts/AuthContext';
import { validateFinancialBalance } from '@/utils/financialValidation';
import { useToast } from "@/hooks/use-toast";
import { priceStore } from '@/services/crypto/price/priceStore';
import { stakingConfig } from '@/components/staking/config';
import { initialPrices } from '@/services/crypto/initialData';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { 
  resolveTokenFromText, 
  generateTokenClarificationMessage, 
  generateUnknownTokenMessage,
  TokenResolutionResult
} from '@/services/alfred/tokenNormalization';
import { calculateRequiredCollateral, FIXED_LTV_RATIO } from '@/services/crypto/ltvService';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface TransactionConfirmation {
  action: string;
  details: {
    amount: number;
    fromToken?: string;
    toToken?: string;
    token?: string;
    collateral?: string;
    period?: number;
    apr?: number;
    type: string;
    description: string;
    originalUsdAmount?: number;
  };
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

interface OperationContext {
  action: string;
  slots: { [key: string]: any };
  missingSlots: string[];
  isComplete: boolean;
  type?: string;
  data?: any;
}

interface TokenDisambiguation {
  token: string;
  candidates: { symbol: string; name: string; }[];
  operationContext: OperationContext | null;
  contextSlot: string;
}

// Helper function to parse USD amounts from text (excludes stablecoins for non-borrowing contexts)
const parseUsdAmount = (text: string, allowWithStablecoins = false): number | null => {
  // Check if text contains stablecoins - exclude them from USD detection unless explicitly allowed
  const stablecoinPatterns = /\b(?:usdt|usdc|dai|busd)\b/i;
  if (!allowWithStablecoins && stablecoinPatterns.test(text)) {
    return null;
  }
  
  const usdPatterns = [
    /\$(\d+(?:[.,]\d+)?)/i,
    /(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)/i,
    /(\d+(?:[.,]\d+)?)\s*(?:em\s+)?(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)/i
  ];
  
  for (const pattern of usdPatterns) {
    const match = text.match(pattern);
    if (match) {
      const amount = parseFloat(match[1].replace(',', '.'));
      if (!isNaN(amount) && amount > 0) {
        return amount;
      }
    }
  }
  
  return null;
};

// Helper function to get token price with fallbacks
const getPrice = (symbol: string): number => {
  const price = priceStore.prices.find(p => p.symbol === symbol)?.price;
  if (price) return price;
  
  const fallbackPrice = initialPrices.find(p => p.symbol === symbol)?.price;
  if (fallbackPrice) return fallbackPrice;
  
  const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
  if (stablecoins.includes(symbol)) return 1.0;
  
  return 0;
};

// Helper function to convert USD to token amount
const usdToToken = (usdAmount: number, tokenSymbol: string): number => {
  const price = getPrice(tokenSymbol);
  if (price === 0) return 0;
  return usdAmount / price;
};

// Helper function to generate standardized USD confirmation messages
const generateUsdConfirmationMessage = (
  usdAmount: number, 
  tokenAmount: number, 
  tokenSymbol: string,
  operation: string
): string => {
  const formattedUsdAmount = usdAmount.toFixed(2);
  const formattedTokenAmount = tokenAmount.toFixed(6).replace(/\.?0+$/, '');
  
  return `Ok, ${formattedUsdAmount} USD equivalem a ~${formattedTokenAmount} ${tokenSymbol.toUpperCase()}. Vou usar essa quantia para ${operation}.`;
};

// Helper function to detect USD-based operations first - HIGHEST PRIORITY
const detectUsdOperations = (text: string): OperationContext | null => {
  console.log('💰 Detecting USD operations in text:', text);
  const lowerText = text.toLowerCase();
  
  // Check for borrowing operations first (allow USD with stablecoins)
  if (lowerText.includes('tomar emprestado') || lowerText.includes('pedir emprestado') || lowerText.includes('pegar emprestado') || lowerText.includes('borrowing')) {
    const usdAmount = parseUsdAmount(text, true); // Allow USD with stablecoins for borrowing
    if (usdAmount) {
      console.log('💰 USD borrowing detected:', usdAmount);
      // Use the second detectUsdOperations function logic for borrowing
      const usdBorrowingPattern = /\b(?:tomar\s+emprestado|pedir\s+emprestado|pegar\s+emprestado|borrowing)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)(?:\s+(?:usando|com)\s+(\w+))?/i;
      
      const match = text.match(usdBorrowingPattern);
      console.log('🎯 [USD DETECTION] Regex match result:', match);
      if (match) {
        console.log('✅ [USD DETECTION] Pattern matched successfully!');
        const borrowTokenStr = match[2];
        const collateralTokenStr = match[3];
        
        console.log('📊 [USD DETECTION] Parsed values:', { usdAmount, borrowTokenStr, collateralTokenStr });
        
        const borrowTokenResult = resolveTokenFromText(borrowTokenStr);
        
        if (borrowTokenResult.type === 'exact' && usdAmount > 0) {
          console.log('🎯 [USD DETECTION] Token resolution successful:', borrowTokenResult);
          const borrowPrice = getPrice(borrowTokenResult.symbol);
          if (borrowPrice === 0) {
            console.log('❌ [USD DETECTION] No price found for:', borrowTokenResult.symbol);
            return null;
          }
          
          const borrowAmount = usdAmount / borrowPrice;
          
          let collateralAsset = null;
          let collateralAmount = undefined;
          
          if (collateralTokenStr) {
            console.log('🔧 [USD DETECTION] Processing collateral token:', collateralTokenStr);
            const collateralTokenResult = resolveTokenFromText(collateralTokenStr);
            if (collateralTokenResult.type === 'exact') {
              collateralAsset = collateralTokenResult.symbol;
              const collateralPrice = getPrice(collateralAsset);
              if (collateralPrice > 0) {
                const requiredCollateralUsd = usdAmount / FIXED_LTV_RATIO;
                collateralAmount = undefined;
                console.log('💰 [USD DETECTION] Calculated collateral:', { 
                  requiredCollateralUsd, 
                  collateralPrice, 
                  collateralAmount 
                });
              }
            }
          }
          
          const result = {
            action: 'borrowing',
            slots: {
              borrowAmount,
              borrowAsset: borrowTokenResult.symbol,
              collateralAsset,
              collateralAmount,
              originalUsdAmount: usdAmount
            },
            missingSlots: [],
            isComplete: !!collateralAsset
          };
          
          console.log('🎯 [USD DETECTION] Final borrowing result:', result);
          return result;
        } else {
          console.log('❌ [USD DETECTION] Token resolution failed or invalid amount');
        }
      } else {
        console.log('❌ [USD DETECTION] No regex match found');
      }
    }
  }
  
  // Check for USD amount for other operations (exclude stablecoins)
  const usdAmount = parseUsdAmount(text, true);
  if (!usdAmount) {
    return null;
  }
  
  console.log('💰 USD amount detected:', usdAmount);
  
  // USD-based staking detection - Pattern: "staking de 1000 usd em xrp por 90 dias"
  if (lowerText.includes('staking') || lowerText.includes('stak') || lowerText.includes('apostar') || lowerText.includes('bloquear')) {
    const stakingPatterns = [
      /\b(?:staking|stak|apostar|bloquear|render)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de|para)\s+(\w+)(?:\s+por\s+(\d+)\s+dias?)?/i,
      /\b(?:staking|stak|apostar|bloquear|render)\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de|para)\s+(\w+)(?:\s+por\s+(\d+)\s+dias?)?/i
    ];
    
    for (const pattern of stakingPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Staking pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const tokenStr = match[2];
        const lockPeriod = match[3] ? parseInt(match[3]) : 30; // Default 30 days
        
        const tokenResult = resolveTokenFromText(tokenStr);
        
        if (tokenResult.type === 'exact' && usdAmount > 0) {
          const tokenAmount = usdToToken(usdAmount, tokenResult.symbol);
          
          if (tokenAmount > 0) {
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              tokenAmount, 
              tokenResult.symbol,
              'o staking'
            );
            
            return {
              action: 'staking',
              slots: {
                amount: tokenAmount,
                token: tokenResult.symbol,
                lockPeriod: lockPeriod,
                originalUsdAmount: usdAmount,
                confirmationMessage
              },
              missingSlots: [],
              isComplete: true
            };
          }
        }
      }
    }
  }
  
  // USD-based lending detection - Pattern: "emprestar 250 usd em xrp"
  if (lowerText.includes('emprestar') || lowerText.includes('lend') || lowerText.includes('render') || lowerText.includes('empréstimo')) {
    const lendingPatterns = [
      /\b(?:emprestar|lend|render|empréstimo)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de|para)\s+(\w+)/i,
      /\b(?:emprestar|lend|render|empréstimo)\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de|para)\s+(\w+)/i
    ];
    
    for (const pattern of lendingPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Lending pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const tokenStr = match[2];
        
        const tokenResult = resolveTokenFromText(tokenStr);
        
        if (tokenResult.type === 'exact' && usdAmount > 0) {
          const tokenAmount = usdToToken(usdAmount, tokenResult.symbol);
          
          if (tokenAmount > 0) {
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              tokenAmount, 
              tokenResult.symbol,
              'o empréstimo'
            );
            
            return {
              action: 'lending',
              slots: {
                amount: tokenAmount,
                token: tokenResult.symbol,
                originalUsdAmount: usdAmount,
                confirmationMessage
              },
              missingSlots: [],
              isComplete: true
            };
          }
        }
      }
    }
  }

  // USD-based swap detection - Pattern: "swap de 500 usd em btc para xrp"
  if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter')) {
    const completeUsdSwapPatterns = [
      /\b(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:para|to)\s+(\w+)/i,
      /\b(?:swap|trocar|converter)\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:para|to)\s+(\w+)/i
    ];
    
    for (const pattern of completeUsdSwapPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Complete Swap pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const fromTokenStr = match[2];
        const toTokenStr = match[3];
        
        const fromTokenResult = resolveTokenFromText(fromTokenStr);
        const toTokenResult = resolveTokenFromText(toTokenStr);
        
        if (fromTokenResult.type === 'exact' && toTokenResult.type === 'exact' && usdAmount > 0) {
          const fromAmount = usdToToken(usdAmount, fromTokenResult.symbol);
          const fromPrice = getPrice(fromTokenResult.symbol);
          
          if (fromAmount > 0 && fromPrice > 0) {
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              fromAmount, 
              fromTokenResult.symbol,
              'o swap'
            );
            
            return {
              action: 'swap',
              slots: {
                amount: fromAmount,
                fromToken: fromTokenResult.symbol,
                toToken: toTokenResult.symbol,
                originalUsdAmount: usdAmount,
                confirmationMessage
              },
              missingSlots: [],
              isComplete: true
            };
          }
        }
      }
    }
  }
  
  return null;
};

// Detection for complete operations with token amounts - PRIORITY 2
const detectCompleteOperations = (text: string): OperationContext | null => {
  console.log('🔄 Detecting complete operations in text:', text);
  
  // Pattern for complete lending: "emprestar 1000 usdt" or "emprestar 500 xrp"
  const completeLendingPatterns = [
    /\b(?:emprestar|lend|render|empréstimo)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)/i,
    /\b(?:emprestar|lend|render|empréstimo)\s+(\d+(?:[.,]\d+)?)\s+(\w+)/i
  ];
  
  for (const pattern of completeLendingPatterns) {
    const match = text.match(pattern);
    if (match) {
      console.log('🎯 Complete lending pattern matched:', match);
      
      const amount = parseFloat(match[1].replace(',', '.'));
      const tokenStr = match[2];
      
      const tokenResult = resolveTokenFromText(tokenStr);
      
      if (tokenResult.type === 'exact' && amount > 0) {
        console.log('✅ Complete lending operation validated:', {
          amount,
          token: tokenResult.symbol
        });
        
        return {
          action: 'lending',
          slots: {
            amount: amount,
            token: tokenResult.symbol
          },
          missingSlots: [],
          isComplete: true
        };
      }
    }
  }

  // Pattern for complete non-USD borrowing: "tomar emprestado 1 eth usando usdt"
  const completeBorrowingPatterns = [
    /\b(?:tomar\s+emprestado|pedir\s+emprestado|pegar\s+emprestado|borrowing)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+(?:usando|com)\s+(\w+))/i,
    /\b(?:tomar\s+emprestado|pedir\s+emprestado|pegar\s+emprestado|borrowing)\s+(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+(?:usando|com)\s+(\w+))/i
  ];
  
  for (const pattern of completeBorrowingPatterns) {
    const match = text.match(pattern);
    if (match) {
      console.log('🎯 Complete borrowing pattern matched:', match);
      
      const amount = parseFloat(match[1].replace(',', '.'));
      const borrowTokenStr = match[2];
      const collateralTokenStr = match[3];
      
      const borrowTokenResult = resolveTokenFromText(borrowTokenStr);
      const collateralTokenResult = resolveTokenFromText(collateralTokenStr);
      
      if (borrowTokenResult.type === 'exact' && collateralTokenResult.type === 'exact' && amount > 0) {
        console.log('✅ Complete borrowing operation validated:', {
          amount,
          borrowToken: borrowTokenResult.symbol,
          collateralToken: collateralTokenResult.symbol
        });
        
        // Calculate required collateral amount
        const prices = [...priceStore.prices];
        const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD'];
        stablecoins.forEach(coin => {
          if (!prices.find(p => p.symbol === coin)) {
            prices.push({ symbol: coin, price: 1.0, name: coin, change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: new Date().toISOString() });
          }
        });
        
        const borrowPrice = prices.find(p => p.symbol === borrowTokenResult.symbol)?.price || 0;
        const collateralPrice = prices.find(p => p.symbol === collateralTokenResult.symbol)?.price || (stablecoins.includes(collateralTokenResult.symbol) ? 1.0 : 0);
        
        let calculatedCollateralAmount = undefined;
        if (borrowPrice > 0 && collateralPrice > 0) {
          const borrowValueUsd = amount * borrowPrice;
          const requiredCollateralUsd = borrowValueUsd / FIXED_LTV_RATIO;
          calculatedCollateralAmount = undefined;
        }
        
        return {
          action: 'borrowing',
          slots: {
            borrowAmount: amount,
            borrowAsset: borrowTokenResult.symbol,
            collateralAsset: collateralTokenResult.symbol,
            collateralAmount: calculatedCollateralAmount
          },
          missingSlots: [],
          isComplete: true
        };
      }
    }
  }

  
  // Pattern for complete swaps: "swap de 1000 usdt para btc"
  const completeSwapPatterns = [
    /\b(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)\s+(?:para|to)\s+(\w+)/i,
    /\b(?:swap|trocar|converter)\s+(\d+(?:[.,]\d+)?)\s+(\w+)\s+(?:para|to)\s+(\w+)/i
  ];
  
  for (const pattern of completeSwapPatterns) {
    const match = text.match(pattern);
    if (match) {
      console.log('🎯 Complete swap pattern matched:', match);
      
      const amount = parseFloat(match[1].replace(',', '.'));
      const fromTokenStr = match[2];
      const toTokenStr = match[3];
      
      const fromTokenResult = resolveTokenFromText(fromTokenStr);
      const toTokenResult = resolveTokenFromText(toTokenStr);
      
      if (fromTokenResult.type === 'exact' && toTokenResult.type === 'exact' && amount > 0) {
        console.log('✅ Complete swap operation validated:', {
          amount,
          fromToken: fromTokenResult.symbol,
          toToken: toTokenResult.symbol
        });
        
        return {
          action: 'swap',
          slots: {
            amount: amount,
            fromToken: fromTokenResult.symbol,
            toToken: toTokenResult.symbol
          },
          missingSlots: [],
          isComplete: true
        };
      }
    }
  }
  
  return null;
};

// Helper function to detect numerical context for collateral amounts
const detectNumericalContext = (text: string, currentContext: OperationContext | null): OperationContext | null => {
  // Check if input is just a number (for collateral amount)
  const numericalMatch = text.match(/^\s*(\d+(?:[.,]\d+)?)\s*$/);
  if (numericalMatch && currentContext && currentContext.action === 'borrowing' && currentContext.missingSlots.includes('collateralAmount')) {
    const amount = parseFloat(numericalMatch[1].replace(',', '.'));
    
    console.log('🔢 Numerical context detected for borrowing:', { amount, currentContext });
    
    return {
      ...currentContext,
      slots: {
        ...currentContext.slots,
        collateralAmount: amount
      },
      missingSlots: [],
      isComplete: true
    };
  }
  
  return null;
};

// Simple pattern detection for basic operations - PRIORITY 3
const detectSimpleOperations = (text: string): OperationContext | null => {
  const lowerText = text.toLowerCase();
  
  // Simple borrowing pattern: "tomar emprestado 3 sol" (missing collateral)
  const borrowMatch = text.match(/\b(?:tomar\s+emprestado|pedir\s+emprestado|pegar\s+emprestado|borrowing)\s+(\d+(?:[.,]\d+)?)\s+(\w+)/i);
  if (borrowMatch) {
    const amount = parseFloat(borrowMatch[1].replace(',', '.'));
    const assetResult = resolveTokenFromText(borrowMatch[2]);
    
    if (assetResult.type === 'exact' && amount > 0) {
      return {
        action: 'borrowing',
        slots: {
          amount: amount,
          borrowAsset: assetResult.symbol
        },
        missingSlots: ['collateralAsset'],
        isComplete: false
      };
    }
  }
  
  // Simple swap pattern: "swap btc para eth"
  const swapMatch = text.match(/\b(?:swap|trocar|converter)\s+(\w+)\s+(?:para|to|em)\s+(\w+)/i);
  if (swapMatch) {
    const fromTokenResult = resolveTokenFromText(swapMatch[1]);
    const toTokenResult = resolveTokenFromText(swapMatch[2]);
    
    if (fromTokenResult.type === 'exact' && toTokenResult.type === 'exact') {
      return {
        action: 'swap',
        slots: {
          fromToken: fromTokenResult.symbol,
          toToken: toTokenResult.symbol
        },
        missingSlots: ['amount'],
        isComplete: false
      };
    }
  }
  
  return null;
};

// Direct staking detection (no USD conversion)
const detectDirectStakingOperation = (text: string): OperationContext | null => {
  const lowerText = text.toLowerCase();
  
  // Check if it's a staking command
  if (!lowerText.includes('stak') && !lowerText.includes('apostar') && !lowerText.includes('bloquear')) {
    return null;
  }
  
  // Patterns for direct staking: "staking de 1000 USDT por 90 dias"
  const directStakingPatterns = [
    /\b(?:staking|stak|apostar|bloquear|render)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+por\s+(\d+)\s+dias?)?/i,
    /\b(?:staking|stak|apostar|bloquear)\s+(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+por\s+(\d+)\s+dias?)?/i
  ];
  
  for (const pattern of directStakingPatterns) {
    const match = text.match(pattern);
    if (match) {
      console.log('🎯 [DIRECT STAKING] Pattern matched:', match);
      
      const amount = parseFloat(match[1].replace(',', '.'));
      const tokenStr = match[2];
      const lockPeriod = match[3] ? parseInt(match[3]) : 30; // Default 30 days
      
      // Resolve token
      const tokenResult = resolveTokenFromText(tokenStr);
      
      if (tokenResult.type === 'exact' && amount > 0) {
        console.log('✅ [DIRECT STAKING] Valid staking detected:', {
          amount,
          token: tokenResult.symbol,
          lockPeriod
        });
        
        return {
          action: 'staking',
          slots: {
            amount: amount,
            token: tokenResult.symbol,
            lockPeriod: lockPeriod
          },
          missingSlots: [],
          isComplete: true
        };
      } else {
        console.log('❌ [DIRECT STAKING] Invalid token or amount');
      }
    }
  }
  
  return null;
};

export const useAlfredChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<TransactionConfirmation | null>(null);
  const [pendingBorrowingIntent, setPendingBorrowingIntent] = useState<any>(null);
  const [pendingBlockchainInsurance, setPendingBlockchainInsurance] = useState<any>(null);
  const [pendingP2PInsurance, setPendingP2PInsurance] = useState<any>(null);
  const [pendingStaking, setPendingStaking] = useState<any>(null);
  const [pendingSwap, setPendingSwap] = useState<any>(null);
  const [currentContext, setCurrentContext] = useState<OperationContext | null>(null);
  const [tokenDisambiguation, setTokenDisambiguation] = useState<TokenDisambiguation | null>(null);
  const [disambiguationAttempts, setDisambiguationAttempts] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  const { profile } = useAuth();

  const { executeTrade } = useTradeActions();
  const stakingContext = useStaking();
  const { createLendingPosition } = useLending();
  const { createStakingPosition } = useWallet();
  
  // Initialize session on mount
  useEffect(() => {
    const initSession = async () => {
      const newSessionId = await createSession();
      if (newSessionId) {
        setSessionId(newSessionId);
      }
    };
    initSession();
  }, []);
  
  // Get user profile for personalized responses
  const getUserProfile = useCallback(() => {
    return profile?.preferences?.userProfile || null;
  }, [profile]);

  const addMessage = useCallback((text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  }, []);

  // Update the last assistant message progressively (for streaming)
  const updateLastAssistantMessage = useCallback((text: string) => {
    setMessages(prev => {
      const lastMsg = prev[prev.length - 1];
      if (lastMsg && !lastMsg.isUser) {
        return [...prev.slice(0, -1), { ...lastMsg, text }];
      }
      // If no assistant message yet, add one
      return [...prev, {
        id: Date.now().toString(),
        text,
        isUser: false,
        timestamp: new Date()
      }];
    });
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const toggleMinimized = useCallback(() => {
    setIsMinimized(prev => !prev);
  }, []);

  const clearConfirmation = useCallback(() => {
    setPendingConfirmation(null);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Helper function to detect if input is a question vs a command
  const isQuestion = (text: string): boolean => {
    const lowerText = text.toLowerCase().trim();
    
    // Strong question indicators that should always be treated as questions
    const strongQuestionWords = ['como', 'o que', 'quando', 'por que', 'por quê', 'qual', 'onde', 'what', 'how', 'when', 'why', 'where', 'which'];
    const hasStrongQuestionWord = strongQuestionWords.some(word => lowerText.includes(word));
    
    // Question patterns that indicate informational requests
    const questionPatterns = [
      'como funciona',
      'o que é',
      'o que significa',
      'serve para',
      'explica',
      'explicar',
      'pode explicar',
      'me explica',
      'queria saber',
      'gostaria de saber',
      'posso saber',
      'consegue explicar'
    ];
    
    const hasQuestionPattern = questionPatterns.some(pattern => lowerText.includes(pattern));
    
    // Check for question mark
    const hasQuestionMark = text.includes('?');
    
    // Enhanced detection: if it has a strong question word OR a clear question pattern OR question mark
    const isDefinitelyQuestion = hasStrongQuestionWord || hasQuestionPattern || hasQuestionMark;
    
    // Additional check: if text contains question words with informational context
    const informationalContext = lowerText.includes('funciona') || lowerText.includes('significa') || lowerText.includes('serve');
    const hasQuestionContext = hasStrongQuestionWord && informationalContext;
    
    console.log('🔍 Question detection for:', text);
    console.log('📊 Detection results:', {
      hasStrongQuestionWord,
      hasQuestionPattern, 
      hasQuestionMark,
      hasQuestionContext,
      isDefinitelyQuestion: isDefinitelyQuestion || hasQuestionContext
    });
    
    return isDefinitelyQuestion || hasQuestionContext;
  };

  const sendMessage = useCallback(async (userInput: string) => {
    if (!userInput.trim()) return;
    
    console.log('\n🤖 [ALFRED] sendMessage called with:', userInput);
    addMessage(userInput, true);
    setIsLoading(true);
    
    // Check if it's a question - if so, skip operation detection and go directly to Alfred API with streaming
    if (isQuestion(userInput)) {
      console.log('❓ Question detected, skipping operation detection and going to Alfred API (streaming)');
      try {
        const userProfile = getUserProfile();
        
        // Build conversation history from current messages
        const conversationHistory: ChatMessage[] = messages.map(m => ({
          role: m.isUser ? 'user' as const : 'assistant' as const,
          content: m.text
        }));
        conversationHistory.push({ role: 'user', content: userInput });

        // Add placeholder assistant message for streaming
        addMessage('', false);

        await streamAlfred(
          {
            messages: conversationHistory,
            userProfile: userProfile || undefined,
            sessionId: sessionId || undefined,
          },
          // onToken: update message progressively
          (_token, fullText) => {
            updateLastAssistantMessage(fullText);
          },
          // onComplete
          (fullText) => {
            if (!fullText) {
              updateLastAssistantMessage("Desculpe, não consegui processar sua pergunta.");
            }
            setIsLoading(false);
          },
          // onError: fallback to non-streaming
          async (error) => {
            console.warn('Streaming failed, falling back to non-streaming:', error);
            try {
              const response = await queryAlfred(userInput, userProfile || undefined);
              if (response.error) {
                updateLastAssistantMessage(`Erro: ${response.error}`);
              } else {
                updateLastAssistantMessage(response.reply || "Desculpe, não consegui processar sua pergunta.");
              }
            } catch (fallbackError) {
              console.error('Fallback also failed:', fallbackError);
              updateLastAssistantMessage("Desculpe, ocorreu um erro ao processar sua pergunta.");
            }
            setIsLoading(false);
          }
        );
      } catch (error) {
        console.error('Error querying Alfred:', error);
        addMessage("Desculpe, ocorreu um erro ao processar sua pergunta.", false);
        setIsLoading(false);
      }
      return;
    }
    
    // Add early return flag to prevent multiple detections
    let operationHandled = false;
    
    try {
      // PRIORITY 0: Check for numerical context (collateral amounts for pending borrowing)
      const numericalContext = detectNumericalContext(userInput, currentContext);
      if (numericalContext && numericalContext.isComplete && numericalContext.action === 'borrowing') {
        console.log('✅ Numerical context completed borrowing operation:', numericalContext);
        operationHandled = true;
        
        // Set up borrowing intent with all required data
        const borrowingIntent = {
          asset: numericalContext.slots.asset,
          amount: numericalContext.slots.amount,
          collateralAsset: numericalContext.slots.collateralAsset,
          collateralAmount: numericalContext.slots.collateralAmount
        };
        
        setPendingBorrowingIntent(borrowingIntent);
        setCurrentContext(null); // Clear context
        addMessage(`Abrindo confirmação: tomar ${numericalContext.slots.amount} ${numericalContext.slots.asset.toUpperCase()} usando ${numericalContext.slots.collateralAmount} ${numericalContext.slots.collateralAsset.toUpperCase()} como colateral.`, false);
        setIsLoading(false);
        return;
      }
      
      // PRIORITY 0.5: Check if we have an existing borrowing context and user is providing collateral asset
      if (currentContext && currentContext.action === 'borrowing' && currentContext.missingSlots.includes('collateralAsset')) {
        const tokenResult = resolveTokenFromText(userInput.trim());
        
        if (tokenResult.type === 'exact') {
          console.log('✅ Completing borrowing context with collateral asset:', tokenResult.symbol);
          operationHandled = true;
          
          // Complete the borrowing context
          const completedContext = {
            ...currentContext,
            slots: {
              ...currentContext.slots,
              collateralAsset: tokenResult.symbol
            },
            missingSlots: [],
            isComplete: true
          };
          
          // Set up borrowing intent
          const borrowingIntent = {
            borrowAsset: completedContext.slots['borrowAsset'] || completedContext.slots['asset'],
            borrowAmount: completedContext.slots['amount'],
            collateralAsset: tokenResult.symbol,
            collateralAmount: completedContext.slots['collateralAmount'],
            originalUsdAmount: completedContext.slots['originalUsdAmount']
          };
          
          setPendingBorrowingIntent(borrowingIntent);
          setCurrentContext(null); // Clear context
          const borrowAsset = completedContext.slots['borrowAsset'] || completedContext.slots['asset'];
          addMessage(`Abrindo confirmação: tomar ${completedContext.slots['amount']} ${borrowAsset.toUpperCase()} usando ${tokenResult.symbol.toUpperCase()} como colateral.`, false);
          setIsLoading(false);
          return;
        }
      }
      
      // PRIORITY 0.8: Check for DIRECT staking operations (before USD operations)
      console.log('🔍 [ALFRED] Starting operation detection for:', userInput);
      console.log('🔍 [ALFRED] operationHandled flag:', operationHandled);
      
      const directStakingOp = detectDirectStakingOperation(userInput);
      console.log('🔍 [DIRECT STAKING] Check result:', directStakingOp);

      if (directStakingOp && directStakingOp.isComplete && !operationHandled) {
        console.log('✅ [DIRECT STAKING] Direct staking operation detected:', directStakingOp);
        operationHandled = true;
        
        // Create transaction confirmation for direct staking (like swap does)
        const transactionConfirmation: TransactionConfirmation = {
          action: 'staking',
          details: {
            token: directStakingOp.slots.token,
            amount: directStakingOp.slots.amount,
            period: directStakingOp.slots.lockPeriod,
            type: 'staking',
            description: `Staking ${directStakingOp.slots.amount} ${directStakingOp.slots.token.toUpperCase()} por ${directStakingOp.slots.lockPeriod} dias`
          },
          onConfirm: async () => {
            try {
              const apy = 8.5; // Default APY for staking
              await createStakingPosition(
                directStakingOp.slots.token.toUpperCase(),
                directStakingOp.slots.amount,
                apy
              );
              toast({
                title: "Staking realizado!",
                description: `Staking de ${directStakingOp.slots.amount} ${directStakingOp.slots.token.toUpperCase()} por ${directStakingOp.slots.lockPeriod} dias realizado com sucesso.`
              });
            } catch (error) {
              console.error('Error creating staking position:', error);
              toast({
                title: "Erro no staking",
                description: "Ocorreu um erro ao realizar o staking.",
                variant: "destructive"
              });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => {
            setPendingConfirmation(null);
            addMessage("Staking cancelado.", false);
          }
        };
        
        setPendingConfirmation(transactionConfirmation);
        addMessage(`Abrindo confirmação: staking ${directStakingOp.slots.amount} ${directStakingOp.slots.token.toUpperCase()} por ${directStakingOp.slots.lockPeriod} dias.`, false);
        setIsLoading(false);
        console.log('🚪 [DIRECT STAKING] Early return executed - operation complete');
        return;
      }
      
      // PRIORITY 1: Check for USD operations (highest priority - real USD only)
      const usdOperation = detectUsdOperations(userInput);
      console.log('🔍 [USD DETECTION] USD Operation check result:', usdOperation);
      
      if (usdOperation && usdOperation.isComplete) {
        console.log('✅ [USD DETECTION] USD operation detected and complete:', usdOperation);
        operationHandled = true;
        
        // Handle borrowing operations differently - use BorrowingConfirmationDialog
        if (usdOperation.action === 'borrowing') {
          console.log('🎯 [USD BORROW] Processing complete USD borrowing operation');
          console.log('🎯 [USD BORROW] Operation data:', {
            borrowAsset: usdOperation.slots.borrowAsset,
            borrowAmount: usdOperation.slots.borrowAmount, // Use borrowAmount instead of amount
            collateralAsset: usdOperation.slots.collateralAsset,
            collateralAmount: usdOperation.slots.collateralAmount,
            originalUsdAmount: usdOperation.slots.originalUsdAmount
          });
          
          const borrowingIntent = {
            borrowAsset: usdOperation.slots.borrowAsset,
            borrowAmount: usdOperation.slots.borrowAmount, // Use borrowAmount instead of amount
            collateralAsset: usdOperation.slots.collateralAsset,
            collateralAmount: usdOperation.slots.collateralAmount,
            originalUsdAmount: usdOperation.slots.originalUsdAmount
          };
          
          console.log('🚀 [USD BORROW] Setting pending borrowing intent:', borrowingIntent);
          console.log('🚀 [USD BORROW] About to call setPendingBorrowingIntent with:', borrowingIntent);
          setPendingBorrowingIntent(borrowingIntent);
          console.log('🚀 [USD BORROW] setPendingBorrowingIntent called successfully');
          
          addMessage(`Abrindo confirmação: tomar ${usdOperation.slots.originalUsdAmount} USD em ${usdOperation.slots.borrowAsset.toUpperCase()} usando ${usdOperation.slots.collateralAsset.toUpperCase()} como colateral. Por favor, confirme ou cancele.`, false);
          setIsLoading(false);
          console.log('🚪 [USD BORROW] Early return executed - operation complete');
          return;
        }
        
        // Handle USD swap operations - use TransactionConfirmation
        if (usdOperation.action === 'swap') {
          const fromPrice = getPrice(usdOperation.slots.fromToken);
          const toPrice = getPrice(usdOperation.slots.toToken);
          const toAmount = (usdOperation.slots.amount * fromPrice) / toPrice;
          
          const transactionConfirmation: TransactionConfirmation = {
            action: 'swap',
            details: {
              fromToken: usdOperation.slots.fromToken,
              toToken: usdOperation.slots.toToken,
              amount: usdOperation.slots.amount,
              type: 'swap',
              description: `Swap ${usdOperation.slots.originalUsdAmount} USD de ${usdOperation.slots.fromToken.toUpperCase()} para ${usdOperation.slots.toToken.toUpperCase()}`,
              originalUsdAmount: usdOperation.slots.originalUsdAmount,
            },
            onConfirm: async () => {
              try {
                await executeTrade({
                  type: 'SWAP',
                  fromCrypto: usdOperation.slots.fromToken,
                  toCrypto: usdOperation.slots.toToken,
                  fromAmount: usdOperation.slots.amount,
                  toAmount: toAmount,
                  price: toPrice,
                  fee: 0,
                  availableBalance: usdOperation.slots.amount
                });
                toast({
                  title: "Swap executado com sucesso!",
                  description: `Swap realizado com sucesso.`
                });
              } catch (error) {
                console.error('Error executing swap:', error);
                toast({
                  title: "Erro no swap",
                  description: "Ocorreu um erro ao executar o swap.",
                  variant: "destructive"
                });
              }
              setPendingConfirmation(null);
            },
            onCancel: () => {
              setPendingConfirmation(null);
              addMessage("Swap cancelado.", false);
            }
          };
          
          setPendingConfirmation(transactionConfirmation);
          addMessage(`Abrindo confirmação: swap de ${usdOperation.slots.originalUsdAmount} USD de ${usdOperation.slots.fromToken.toUpperCase()} para ${usdOperation.slots.toToken.toUpperCase()}. Por favor, confirme ou cancele.`, false);
          setIsLoading(false);
          return;
        }
        
        // Handle USD lending operations - use generic TransactionConfirmation for now
        if (usdOperation.action === 'lending') {
          addMessage(`Abrindo confirmação: emprestar ${usdOperation.slots.originalUsdAmount} USD em ${usdOperation.slots.token.toUpperCase()}.`, false);
          
          // Create transaction confirmation for lending operations
          const transactionConfirmation: TransactionConfirmation = {
            action: usdOperation.action,
            details: {
              amount: usdOperation.slots.amount,
              token: usdOperation.slots.token,
              period: usdOperation.slots.lockPeriod,
              fromToken: usdOperation.slots.fromToken,
              toToken: usdOperation.slots.toToken,
              type: usdOperation.action,
              description: `Empréstimo ${usdOperation.slots.amount} ${usdOperation.slots.token.toUpperCase()}`,
              originalUsdAmount: usdOperation.slots.originalUsdAmount,
            },
            onConfirm: async () => {
              try {
                // Use default APY for lending
                const apy = 5.5; // Default APY for lending
                
                await createLendingPosition(
                  usdOperation.slots.token.toUpperCase(),
                  usdOperation.slots.amount,
                  apy
                );
                toast({
                  title: "Operação executada com sucesso!",
                  description: `${usdOperation.action} realizado com sucesso.`
                });
              } catch (error) {
                console.error('Error executing operation:', error);
                toast({
                  title: "Erro na operação",
                  description: "Ocorreu um erro ao executar a operação.",
                  variant: "destructive"
                });
              }
              setPendingConfirmation(null);
            },
            onCancel: () => {
              setPendingConfirmation(null);
              addMessage("Operação cancelada.", false);
            }
          };
          
          setPendingConfirmation(transactionConfirmation);
          setIsLoading(false);
          return;
        }
        
        // Handle USD staking operations - use TransactionConfirmation (like swap)
        if (usdOperation.action === 'staking') {
          console.log('🎯 [STAKING] Processing USD staking operation:', {
            asset: usdOperation.slots.token,
            amount: usdOperation.slots.amount,
            lockPeriod: usdOperation.slots.lockPeriod,
            originalUsdAmount: usdOperation.slots.originalUsdAmount
          });
          
          const transactionConfirmation: TransactionConfirmation = {
            action: 'staking',
            details: {
              token: usdOperation.slots.token,
              amount: usdOperation.slots.amount,
              period: usdOperation.slots.lockPeriod,
              type: 'staking',
              description: `Staking ${usdOperation.slots.originalUsdAmount} USD em ${usdOperation.slots.token.toUpperCase()} por ${usdOperation.slots.lockPeriod} dias`,
              originalUsdAmount: usdOperation.slots.originalUsdAmount
            },
            onConfirm: async () => {
              try {
                const apy = 8.5; // Default APY for staking
                await createStakingPosition(
                  usdOperation.slots.token.toUpperCase(),
                  usdOperation.slots.amount,
                  apy
                );
                toast({
                  title: "Staking realizado!",
                  description: `Staking de ${usdOperation.slots.originalUsdAmount} USD em ${usdOperation.slots.token.toUpperCase()} realizado com sucesso.`
                });
              } catch (error) {
                console.error('Error creating staking position:', error);
                toast({
                  title: "Erro no staking",
                  description: "Ocorreu um erro ao realizar o staking.",
                  variant: "destructive"
                });
              }
              setPendingConfirmation(null);
            },
            onCancel: () => {
              setPendingConfirmation(null);
              addMessage("Staking cancelado.", false);
            }
          };
          
          setPendingConfirmation(transactionConfirmation);
          addMessage(`Abrindo confirmação: staking ${usdOperation.slots.originalUsdAmount} USD em ${usdOperation.slots.token.toUpperCase()} por ${usdOperation.slots.lockPeriod} dias.`, false);
          setIsLoading(false);
          console.log('🚪 [STAKING] Early return executed - operation complete');
          return;
        }
        
        // Create transaction confirmation for all operations
        const transactionConfirmation: TransactionConfirmation = {
          action: usdOperation.action,
          details: {
            amount: usdOperation.slots.amount,
            token: usdOperation.slots.token,
            period: usdOperation.slots.lockPeriod,
            fromToken: usdOperation.slots.fromToken,
            toToken: usdOperation.slots.toToken,
            type: usdOperation.action,
            description: usdOperation.action === 'staking' 
              ? `Staking ${usdOperation.slots.amount} ${usdOperation.slots.token.toUpperCase()} por ${usdOperation.slots.lockPeriod} dias`
              : usdOperation.action === 'lending'
              ? `Empréstimo ${usdOperation.slots.amount} ${usdOperation.slots.token.toUpperCase()}`
              : `${usdOperation.action} ${usdOperation.slots.amount} ${usdOperation.slots.fromToken} para ${usdOperation.slots.toToken}`,
            originalUsdAmount: usdOperation.slots.originalUsdAmount,
          },
          onConfirm: async () => {
            try {
              if (usdOperation.action === 'swap') {
                const fromPrice = getPrice(usdOperation.slots.fromToken);
                const toPrice = getPrice(usdOperation.slots.toToken);
                const toAmount = (usdOperation.slots.amount * fromPrice) / toPrice;
                
                await executeTrade({
                  type: 'SWAP',
                  fromCrypto: usdOperation.slots.fromToken,
                  toCrypto: usdOperation.slots.toToken,
                  fromAmount: usdOperation.slots.amount,
                  toAmount: toAmount,
                  price: toPrice,
                  fee: 0,
                  availableBalance: usdOperation.slots.amount
                });
              } else if (usdOperation.action === 'staking') {
                // Use default APY for staking
                const apy = 8.5; // Default APY
                
                await stakingContext.stake(
                  usdOperation.slots.token.toUpperCase(),
                  usdOperation.slots.amount,
                  apy
                );
              } else if (usdOperation.action === 'lending') {
                // Use default APY for lending
                const apy = 5.5; // Default APY for lending
                
                await createLendingPosition(
                  usdOperation.slots.token.toUpperCase(),
                  usdOperation.slots.amount,
                  apy
                );
              }
              toast({
                title: "Operação executada com sucesso!",
                description: `${usdOperation.action} realizado com sucesso.`
              });
            } catch (error) {
              console.error('Error executing operation:', error);
              toast({
                title: "Erro na operação",
                description: "Ocorreu um erro ao executar a operação.",
                variant: "destructive"
              });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => {
            setPendingConfirmation(null);
            addMessage("Operação cancelada.", false);
          }
        };
        
        setPendingConfirmation(transactionConfirmation);
        setIsLoading(false);
        return;
      }
      
      // Check if operation was already handled to prevent Alfred query
      if (operationHandled) {
        console.log('⚠️ [SAFETY] Operation already handled, preventing further processing');
        setIsLoading(false);
        return;
      }
      
      // PRIORITY 2: Check for complete operations (e.g., "swap de 1000 usdt para btc", "emprestar 1000 usdt")
      const completeOperation = detectCompleteOperations(userInput);
      if (completeOperation) {
        console.log('✅ Complete operation detected:', completeOperation);
        operationHandled = true;
        
        // Handle borrowing operations differently - use BorrowingConfirmationDialog
        if (completeOperation.action === 'borrowing') {
          if (completeOperation.isComplete) {
            const borrowingIntent = {
              borrowAsset: completeOperation.slots.borrowAsset,
              borrowAmount: completeOperation.slots.borrowAmount, // Use borrowAmount consistently
              collateralAsset: completeOperation.slots.collateralAsset,
              collateralAmount: completeOperation.slots.collateralAmount,
              originalUsdAmount: completeOperation.slots.originalUsdAmount
            };
            
            console.log('🎯 [BORROWING INTENT] Setting pending borrowing intent:', borrowingIntent);
            setPendingBorrowingIntent(borrowingIntent);
            
            // Generate appropriate message based on whether it's USD operation and collateral amount
            if (completeOperation.slots.originalUsdAmount) {
              const usdAmount = completeOperation.slots.originalUsdAmount;
              const borrowAmount = completeOperation.slots.borrowAmount;
              const formattedBorrowAmount = borrowAmount.toFixed(6).replace(/\.?0+$/, '');
              
              if (completeOperation.slots.collateralAmount) {
                const formattedCollateralAmount = completeOperation.slots.collateralAmount.toFixed(2);
                addMessage(`Abrindo confirmação: tomar $${usdAmount} (${formattedBorrowAmount} ${completeOperation.slots.borrowAsset.toUpperCase()}) usando ${formattedCollateralAmount} ${completeOperation.slots.collateralAsset.toUpperCase()} como colateral.`, false);
              } else {
                addMessage(`Abrindo confirmação: tomar $${usdAmount} (${formattedBorrowAmount} ${completeOperation.slots.borrowAsset.toUpperCase()}) usando ${completeOperation.slots.collateralAsset.toUpperCase()} como colateral.`, false);
              }
            } else {
              // Regular token-based operation
              if (completeOperation.slots.collateralAmount) {
                addMessage(`Abrindo confirmação: tomar ${completeOperation.slots.borrowAmount} ${completeOperation.slots.borrowAsset.toUpperCase()} usando ${completeOperation.slots.collateralAmount} ${completeOperation.slots.collateralAsset.toUpperCase()} como colateral.`, false);
              } else {
                addMessage(`Abrindo confirmação: tomar ${completeOperation.slots.borrowAmount} ${completeOperation.slots.borrowAsset.toUpperCase()} usando ${completeOperation.slots.collateralAsset.toUpperCase()} como colateral. Informe o colateral no pop-up.`, false);
              }
            }
          } else {
            // Incomplete borrowing, don't ask for collateral amount - let the pop-up handle it
            addMessage(`Qual ativo deseja usar como colateral para tomar emprestado ${completeOperation.slots.borrowAmount} ${completeOperation.slots.borrowAsset}?`, false);
          }
          setIsLoading(false);
          return;
        }
        
        // Different messages for different operations (non-borrowing)
        if (completeOperation.action === 'lending') {
          addMessage(`Abrindo confirmação: emprestar ${completeOperation.slots.amount} ${completeOperation.slots.token.toUpperCase()}`, false);
        } else {
          addMessage(`Abrindo confirmação: trocar ${completeOperation.slots.amount} ${completeOperation.slots.fromToken.toUpperCase()} por ${completeOperation.slots.toToken.toUpperCase()}`, false);
        }
        
        // Create transaction confirmation for complete operations
        const transactionConfirmation: TransactionConfirmation = {
          action: completeOperation.action,
          details: {
            amount: completeOperation.slots.amount,
            fromToken: completeOperation.slots.fromToken,
            toToken: completeOperation.slots.toToken,
            token: completeOperation.slots.token,
            type: completeOperation.action,
            description: completeOperation.action === 'lending'
              ? `Empréstimo ${completeOperation.slots.amount} ${completeOperation.slots.token.toUpperCase()}`
              : `${completeOperation.action} ${completeOperation.slots.amount} ${completeOperation.slots.fromToken} para ${completeOperation.slots.toToken}`
          },
          onConfirm: async () => {
            try {
              if (completeOperation.action === 'swap') {
                const fromPrice = getPrice(completeOperation.slots.fromToken);
                const toPrice = getPrice(completeOperation.slots.toToken);
                const toAmount = (completeOperation.slots.amount * fromPrice) / toPrice;
                
                await executeTrade({
                  type: 'SWAP',
                  fromCrypto: completeOperation.slots.fromToken,
                  toCrypto: completeOperation.slots.toToken,
                  fromAmount: completeOperation.slots.amount,
                  toAmount: toAmount,
                  price: toPrice,
                  fee: 0,
                  availableBalance: completeOperation.slots.amount
                });
              } else if (completeOperation.action === 'lending') {
                // Use default APY for lending
                const apy = 5.5; // Default APY for lending
                
                await createLendingPosition(
                  completeOperation.slots.token.toUpperCase(),
                  completeOperation.slots.amount,
                  apy
                );
              }
              toast({
                title: "Operação executada com sucesso!",
                description: `${completeOperation.action} realizado com sucesso.`
              });
            } catch (error) {
              console.error('Error executing operation:', error);
              toast({
                title: "Erro na operação",
                description: "Ocorreu um erro ao executar a operação.",
                variant: "destructive"
              });
            }
            setPendingConfirmation(null);
          },
          onCancel: () => {
            setPendingConfirmation(null);
            addMessage("Operação cancelada.", false);
          }
        };
        
        setPendingConfirmation(transactionConfirmation);
        setIsLoading(false);
        return;
      }
      
      // Check if operation was already handled to prevent Alfred query
      if (operationHandled) {
        console.log('⚠️ [SAFETY] Operation already handled, preventing further processing');
        setIsLoading(false);
        return;
      }
      
      // PRIORITY 3: Check for simple operations (incomplete operations) - Skip borrowing with USD
      const simpleOperation = detectSimpleOperations(userInput);
      if (simpleOperation && simpleOperation.action !== 'borrowing') {
        operationHandled = true;
        setCurrentContext(simpleOperation);
        addMessage("Qual valor deseja trocar?", false);
        setIsLoading(false);
        return;
      }
      
      // Check if operation was already handled before Alfred query
      if (operationHandled) {
        console.log('⚠️ [SAFETY] Operation already handled, skipping Alfred query');
        setIsLoading(false);
        return;
      }
      
      // Default to Alfred streaming query ONLY if no operation was handled
      console.log('📞 [ALFRED API] No operation detected, querying Alfred with streaming...');
      const userProfile = getUserProfile();
      
      // Build conversation history
      const conversationHistory: ChatMessage[] = messages.map(m => ({
        role: m.isUser ? 'user' as const : 'assistant' as const,
        content: m.text
      }));
      conversationHistory.push({ role: 'user', content: userInput });

      // Add placeholder for streaming
      addMessage('', false);

      await streamAlfred(
        {
          messages: conversationHistory,
          userProfile: userProfile || undefined,
          sessionId: sessionId || undefined,
        },
        (_token, fullText) => {
          updateLastAssistantMessage(fullText);
        },
        (_fullText) => {
          setIsLoading(false);
        },
        async (error) => {
          console.warn('Streaming fallback:', error);
          try {
            const result = await queryAlfred(userInput, userProfile || undefined);
            const response = result.reply || result.error || "Desculpe, não consegui processar sua solicitação.";
            updateLastAssistantMessage(response);
          } catch {
            updateLastAssistantMessage("Desculpe, ocorreu um erro. Tente novamente.");
          }
          setIsLoading(false);
        }
      );
      
    } catch (error) {
      console.error('Error sending message:', error);
      addMessage("Desculpe, ocorreu um erro. Tente novamente.", false);
    } finally {
      setIsLoading(false);
    }
  }, [addMessage, executeTrade, getUserProfile, messages, sessionId, updateLastAssistantMessage]);

  return {
    messages,
    isLoading,
    isMinimized,
    sendMessage,
    pendingConfirmation,
    pendingBorrowingIntent,
    pendingBlockchainInsurance,
    pendingP2PInsurance,
    pendingStaking,
    pendingSwap,
    setPendingConfirmation,
    toggleMinimized,
    clearConfirmation,
    setPendingBorrowingIntent,
    setPendingBlockchainInsurance,
    setPendingP2PInsurance,
    setPendingStaking,
    setPendingSwap,
    currentContext,
    setCurrentContext,
    tokenDisambiguation,
    setTokenDisambiguation,
    disambiguationAttempts,
    setDisambiguationAttempts,
    messagesEndRef,
    addMessage
  };
};
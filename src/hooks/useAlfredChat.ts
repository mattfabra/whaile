import { useState, useCallback, useRef, useEffect } from 'react';
import { queryAlfred } from '@/services/alfred/alfredService';
import { useTradeActions } from '@/components/trading/hooks/useTradeActions';
import { useStaking } from '@/contexts/StakingContext';
import { useLending } from '@/hooks/useLending';
import { useBorrowing } from '@/hooks/useBorrowing';
import { useWallet } from '@/contexts/WalletContext';
import { validateFinancialBalance } from '@/utils/financialValidation';
import { toast } from "@/hooks/use-toast";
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
import { calculateRequiredCollateral } from '@/services/crypto/ltvService';

// Token normalizer helper functions
// ========= SYNONYM CONSTANTS FOR NATURAL LANGUAGE =========
const LANGUAGE_SYNONYMS = {
  // Conversion prepositions - "swap X em Y", "trocar X para Y"
  conversion: ['em', 'para', 'pra', 'por', 'to', 'p/', 'pro', 'até'],
  
  // Collateral prepositions - "usando X", "com Y"
  collateral: ['com', 'usando', 'via', 'através de', 'por meio de', 'with'],
  
  // Time periods - "por 30 dias", "durante 60 dias"
  time: ['por', 'durante', 'pelo período de', 'em', 'ao longo de', 'for'],
  
  // Source prepositions - "de X", "do Y"
  source: ['de', 'do', 'da', 'from', 'a partir de'],
  
  // Action verbs
  swap: ['swap', 'trocar', 'converter', 'cambiar', 'exchange'],
  borrow: ['tomar', 'pegar', 'pedir', 'sacar', 'retirar', 'borrow'],
  stake: ['staking', 'stake', 'aplicar', 'alocar', 'investir', 'colocar', 'depositar'],
  lend: ['emprestar', 'lending', 'lend', 'empréstimo', 'fornecer', 'disponibilizar', 'ofertar']
};

// ========= INTENT CLASSIFICATION SYSTEM =========
const QUESTION_PATTERNS = [
  // Direct question words
  /\b(o que|que|como|quando|onde|por que|porque|qual|quais|quanto|quantos|quem)\b/i,
  
  // Explanation requests
  /\b(explique|me explica|explicar|me fale|fale sobre|me conte|conte sobre)\b/i,
  
  // Information requests
  /\b(funciona|significa|diferença|vantagem|desvantagem|benefício|risco|segurança)\b/i,
  
  // Help requests
  /\b(ajuda|ajudar|info|informação|informações|dúvida|dúvidas|entender)\b/i,
  
  // Hypothetical/explanatory contexts
  /\b(se|caso|quando)\s+(?:alguém|alguem|eu|você|voce)/i,
  /\b(então|entao|aí|ai|daí|dai)\s*,?\s*(?:eu|você|voce)/i,
  /\beu\s+(?:recebo|ganho|tenho|obtenho)/i,
  
  // Question structures
  /\?$/,  // Ends with question mark
  /^(me|você pode|pode|consegue|sabe)/i, // Starts with request phrases
];

const OPERATION_PATTERNS = [
  // Direct action verbs (but will be filtered by explanatory context check)
  /\b(swap|trocar|converter|staking|stake|aplicar|investir|emprestar|lending|tomar|pegar|pedir|sacar|retirar|borrow)\b/i,
  
  // Command structures
  /\b(quero|desejo|gostaria|vou|fazer|realizar|executar)\b.*\b(swap|trocar|staking|empréstimo|lending)\b/i,
  
  // Value-based commands (numbers + tokens)
  /\b\d+.*\b(usdt|btc|eth|bnb|avax|sol|ada|xrp|dot|matic|ltc|usdc|dai)\b/i,
];

/**
 * Detects if the text is in an explanatory/hypothetical context
 */
const isExplanatoryContext = (text: string): boolean => {
  const normalizedText = stripAccents(text.toLowerCase().trim());
  
  // Patterns that indicate explanatory/hypothetical context
  const explanatoryPatterns = [
    // Hypothetical scenarios: "se alguém pegar", "caso eu faça"
    /\b(se|caso)\s+(?:alguém|alguem|eu|você|voce|uma pessoa|o usuário|usuario)/i,
    
    // Consequential expressions: "então eu recebo", "aí eu ganho"
    /\b(então|entao|aí|ai|daí|dai)\s*,?\s*(?:eu|você|voce)\s+(?:recebo|ganho|tenho|obtenho|consigo)/i,
    
    // Explanation patterns: "eu recebo juros se..."
    /\b(?:eu|você|voce)\s+(?:recebo|ganho|tenho|obtenho)\s+.*\b(se|caso|quando)/i,
    
    // Question about receiving/gaining something
    /\b(?:eu|você|voce)\s+(?:recebo|ganho|tenho|obtenho|consigo)\s+(?:juros|rendimento|lucro|benefício)/i,
  ];
  
  const hasExplanatoryContext = explanatoryPatterns.some(pattern => pattern.test(normalizedText));
  
  if (hasExplanatoryContext) {
    console.log(`[INTENT] Explanatory context detected in: "${text}"`);
    return true;
  }
  
  return false;
};

/**
 * Classifies user intent as either 'question', 'operation', or 'ambiguous'
 */
const classifyIntent = (text: string): 'question' | 'operation' | 'ambiguous' => {
  const normalizedText = stripAccents(text.toLowerCase().trim());
  
  console.log(`[INTENT] Classifying: "${text}"`);
  
  // FIRST: Check for explanatory context - this takes priority
  if (isExplanatoryContext(text)) {
    console.log(`[INTENT] Explanatory context detected, treating as question: ${text}`);
    return 'question';
  }
  
  // Check for strong question indicators
  const isStrongQuestion = QUESTION_PATTERNS.some(pattern => pattern.test(normalizedText));
  if (isStrongQuestion) {
    console.log(`[INTENT] Strong question pattern detected: ${text}`);
    return 'question';
  }
  
  // Check for strong operation indicators
  const isStrongOperation = OPERATION_PATTERNS.some(pattern => pattern.test(normalizedText));
  if (isStrongOperation) {
    console.log(`[INTENT] Strong operation pattern detected: ${text}`);
    return 'operation';
  }
  
  // Check for mixed patterns (could be both)
  const hasQuestionElements = QUESTION_PATTERNS.some(pattern => pattern.test(normalizedText));
  const hasOperationElements = OPERATION_PATTERNS.some(pattern => pattern.test(normalizedText));
  
  if (hasQuestionElements && hasOperationElements) {
    console.log(`[INTENT] Ambiguous intent detected (mixed patterns): ${text}`);
    return 'ambiguous';
  }
  
  if (hasQuestionElements) {
    console.log(`[INTENT] Question elements detected: ${text}`);
    return 'question';
  }
  
  if (hasOperationElements) {
    console.log(`[INTENT] Operation elements detected: ${text}`);
    return 'operation';
  }
  
  // Default to question for safety (better to explain than execute wrong action)
  console.log(`[INTENT] No clear patterns, defaulting to question for: ${text}`);
  return 'question';
};

/**
 * Checks if the text is clearly asking a question
 */
const isQuestionIntent = (text: string): boolean => {
  const intent = classifyIntent(text);
  return intent === 'question' || intent === 'ambiguous';
};

/**
 * Checks if the text is clearly requesting an operation
 */
const isOperationIntent = (text: string): boolean => {
  const intent = classifyIntent(text);
  return intent === 'operation';
};

// Create regex patterns from synonyms
const createPatternGroup = (synonyms: string[]): string => synonyms.join('|');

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
  
  // Add common token name mappings
  const commonTokenNames = {
    'bitcoin': 'BTC',
    'ethereum': 'ETH',
    'tether': 'USDT',
    'binance coin': 'BNB',
    'cardano': 'ADA',
    'solana': 'SOL',
    'dogecoin': 'DOGE',
    'chainlink': 'LINK',
    'polygon': 'MATIC',
    'avalanche': 'AVAX',
    'ripple': 'XRP'
  };
  
  // Add common names to token map
  Object.entries(commonTokenNames).forEach(([name, symbol]) => {
    tokenMap.set(name, symbol);
  });
  
  availableTokens.forEach(token => {
    const symbol = token.symbol.toLowerCase();
    const name = token.name ? token.name.toLowerCase() : '';
    tokenMap.set(symbol, token.symbol);
    if (name) {
      tokenMap.set(name, token.symbol);
    }
  });
  
  // Look for matches
  for (const word of words) {
    if (tokenMap.has(word)) {
      return tokenMap.get(word) || null;
    }
  }
  
  return null;
};

const normalizeNumber = (text: string): number => {
  // Enhanced to handle k, m formats like "1k", "1.5k", "2m"
  const patterns = [
    // Format like "1k", "1.5k"
    /(\d+(?:[.,]\d+)?)\s*k\b/i,
    // Format like "1m", "1.5m"  
    /(\d+(?:[.,]\d+)?)\s*m\b/i,
    // Regular numbers
    /(\d+(?:[.,]\d+)?)/
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const numStr = match[1].replace(/,/g, '.');
      let num = parseFloat(numStr);
      
      if (!isNaN(num)) {
        // Apply multiplier for k/m formats
        if (text.toLowerCase().includes(match[0].toLowerCase() + 'k')) {
          num *= 1000;
        } else if (text.toLowerCase().includes(match[0].toLowerCase() + 'm')) {
          num *= 1000000;
        }
        return num;
      }
    }
  }
  
  return 0;
};

// Helper function to parse USD amounts from text
const parseUsdAmount = (text: string): number | null => {
  // Patterns to match USD amounts: $500, 500 USD, 500 dólares, etc.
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
  
  // Fallback to initial prices
  const fallbackPrice = initialPrices.find(p => p.symbol === symbol)?.price;
  if (fallbackPrice) return fallbackPrice;
  
  // Stablecoin fallback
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

// Helper function to detect USD-based operations first - HIGHEST PRIORITY
const detectUsdOperations = (text: string): OperationContext | null => {
  console.log('💰 Detecting USD operations in text:', text);
  const lowerText = text.toLowerCase();
  
  // Check for USD amount first
  const usdAmount = parseUsdAmount(text);
  if (!usdAmount) {
    return null;
  }
  
  console.log('💰 USD amount detected:', usdAmount);
  
  // USD-based swap detection - Pattern: "swap de 500 usd em btc para xrp"
  if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter') || lowerText.includes('cambiar') || lowerText.includes('exchange')) {
    const completeUsdSwapPatterns = [
      // Pattern: "swap de 500 usd em btc para xrp"
      /\b(?:swap|trocar|converter)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:para|to)\s+(\w+)/i,
      // Pattern: "swap 500 usd em btc para xrp" (sem "de")
      /\b(?:swap|trocar|converter)\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:para|to)\s+(\w+)/i
    ];
    
    for (const pattern of completeUsdSwapPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Complete Swap pattern matched:', match);
        
        // Extract USD amount, fromToken, toToken from match groups
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const fromTokenStr = match[2];
        const toTokenStr = match[3];
        
        console.log('🔍 Parsing tokens:', { usdAmount, fromTokenStr, toTokenStr });
        
        const fromTokenResult = resolveTokenFromText(fromTokenStr);
        const toTokenResult = resolveTokenFromText(toTokenStr);
        
        console.log('🔍 Token resolution results:', { 
          fromTokenResult, 
          toTokenResult 
        });
        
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
            
            console.log('✅ Complete USD swap operation ready:', {
              action: 'swap',
              fromToken: fromTokenResult.symbol,
              toToken: toTokenResult.symbol,
              amount: fromAmount,
              originalUsdAmount: usdAmount,
              confirmationMessage
            });
            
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
  
  // USD-based staking detection
  if (lowerText.includes('staking') || lowerText.includes('stake') || lowerText.includes('alocar') || lowerText.includes('aplicar') || lowerText.includes('investir')) {
    // Pattern: "staking de 1000 usd em btc por 90 dias"
    const usdStakingPatterns = [
      /\b(?:staking|stake|alocar|aplicar|investir)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)(?:\s+por\s+(\d+)\s*(?:dia|day)s?)?/i
    ];
    
    for (const pattern of usdStakingPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Staking pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const tokenStr = match[2];
        const period = match[3] ? parseInt(match[3]) : null;
        
        const tokenResult = resolveTokenFromText(tokenStr);
        
        if (tokenResult.type === 'exact' && usdAmount > 0) {
          const tokenAmount = usdToToken(usdAmount, tokenResult.symbol);
          const tokenPrice = getPrice(tokenResult.symbol);
          
          if (tokenAmount > 0 && tokenPrice > 0) {
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              tokenAmount, 
              tokenResult.symbol,
              'o staking'
            );
            
            console.log('✅ Complete USD staking operation ready:', {
              action: 'staking',
              token: tokenResult.symbol,
              amount: tokenAmount,
              period,
              originalUsdAmount: usdAmount,
              confirmationMessage
            });
            
            return {
              action: 'staking',
              slots: {
                amount: tokenAmount,
                token: tokenResult.symbol,
                period: period || 30, // Default to 30 days if not specified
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
  
  // USD-based lending detection
  if (lowerText.includes('emprestar') || lowerText.includes('lending') || lowerText.includes('lend') || lowerText.includes('empréstimo')) {
    // Pattern: "emprestar 500 usd em eth"
    const usdLendingPatterns = [
      /\b(?:emprestar|lending|lend|empréstimo)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)/i
    ];
    
    for (const pattern of usdLendingPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Lending pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const tokenStr = match[2];
        
        const tokenResult = resolveTokenFromText(tokenStr);
        
        if (tokenResult.type === 'exact' && usdAmount > 0) {
          const tokenAmount = usdToToken(usdAmount, tokenResult.symbol);
          const tokenPrice = getPrice(tokenResult.symbol);
          
          if (tokenAmount > 0 && tokenPrice > 0) {
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              tokenAmount, 
              tokenResult.symbol,
              'o empréstimo'
            );
            
            console.log('✅ Complete USD lending operation ready:', {
              action: 'lending',
              token: tokenResult.symbol,
              amount: tokenAmount,
              originalUsdAmount: usdAmount,
              confirmationMessage
            });
            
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
  
  // USD-based borrowing detection  
  if (lowerText.includes('tomar emprest') || lowerText.includes('pegar emprest') || lowerText.includes('pedir emprest') || lowerText.includes('sacar') || lowerText.includes('retirar') || lowerText.includes('borrow')) {
    // Pattern: "tomar emprestado 200 usd em usdt com btc"
    const usdBorrowingPatterns = [
      /\b(?:tomar|pegar|pedir)\s+emprestado\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:com|usando)\s+(\w+)/i,
      /\bborrow\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de|in)\s+(\w+)\s+(?:com|using|with)\s+(\w+)/i
    ];
    
    for (const pattern of usdBorrowingPatterns) {
      const match = text.match(pattern);
      if (match) {
        console.log('🎯 USD Borrowing pattern matched:', match);
        
        const usdAmount = parseFloat(match[1].replace(',', '.'));
        const borrowTokenStr = match[2];
        const collateralTokenStr = match[3];
        
        const borrowTokenResult = resolveTokenFromText(borrowTokenStr);
        const collateralTokenResult = resolveTokenFromText(collateralTokenStr);
        
        if (borrowTokenResult.type === 'exact' && collateralTokenResult.type === 'exact' && usdAmount > 0) {
          const borrowAmount = usdToToken(usdAmount, borrowTokenResult.symbol);
          const borrowPrice = getPrice(borrowTokenResult.symbol);
          
          if (borrowAmount > 0 && borrowPrice > 0) {
            const prices = priceStore.prices || initialPrices;
            const minCollateral = calculateRequiredCollateral(
              borrowAmount,
              borrowTokenResult.symbol,
              collateralTokenResult.symbol,
              prices
            );
            
            const confirmationMessage = generateUsdConfirmationMessage(
              usdAmount, 
              borrowAmount, 
              borrowTokenResult.symbol,
              'o empréstimo'
            );
            
            console.log('✅ Complete USD borrowing operation ready:', {
              action: 'borrowing',
              token: borrowTokenResult.symbol,
              amount: borrowAmount,
              collateralAsset: collateralTokenResult.symbol,
              collateralAmount: minCollateral,
              originalUsdAmount: usdAmount,
              confirmationMessage
            });
            
            return {
              action: 'borrowing',
              slots: {
                amount: borrowAmount,
                token: borrowTokenResult.symbol,
                collateralAsset: collateralTokenResult.symbol,
                collateralAmount: minCollateral,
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

// Helper function to detect regular (non-USD) incomplete operations
const detectIncompleteOperation = (text: string): OperationContext | null => {
  console.log('🔍 Detecting regular operations in text:', text);
  const lowerText = text.toLowerCase();
              console.log('🎯 Complete USD-based swap detected:', {
                usdAmount, 
                fromToken: fromTokenResult.symbol, 
                fromAmount, 
                toToken: toTokenResult.symbol
              });
              
              // Generate confirmation message and dispatch swap event
  
  // Staking detection
  if (LANGUAGE_SYNONYMS.stake.some(word => lowerText.includes(word))) {
    const amount = normalizeNumber(text);
    const tokenResult = resolveTokenFromText(text);
    const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
    const periodMatch = text.match(/(\d+)\s*(dia|day)/i);
    const period = periodMatch ? parseInt(periodMatch[1]) : null;
    
    console.log(`[STAKING_DETECTION] Found: amount=${amount}, token=${token}, period=${period}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for token
    if (token) {
      slots.token = token;
      slots.tokenName = token;
    } else {
      missingSlots.push('token');
    }
    
    // Check for period
    if (period && period > 0) {
      slots.period = period;
    } else {
      missingSlots.push('period');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'staking',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Borrowing detection
  if (lowerText.includes('tomar emprest') || lowerText.includes('pegar emprest') || lowerText.includes('pedir emprest') || lowerText.includes('sacar') || lowerText.includes('retirar') || lowerText.includes('borrow')) {
    const amount = normalizeNumber(text);
    
    // Look for borrowing token and collateral patterns
    let borrowToken: string | null = null;
    let collateralToken: string | null = null;
    
    // Try to find patterns like "tomar emprestado X eth com Y usdt"
    const words = text.split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const tokenResult = resolveTokenFromText(words[i]);
      if (tokenResult.type === 'exact' && tokenResult.symbol) {
        if (!borrowToken) {
          borrowToken = tokenResult.symbol;
        } else if (!collateralToken) {
          // Check if this token appears after collateral indicators
          const prevWords = words.slice(Math.max(0, i-3), i).map(w => w.toLowerCase());
          if (prevWords.includes('com') || prevWords.includes('usando') || prevWords.includes('with')) {
            collateralToken = tokenResult.symbol;
          }
        }
      }
    }
    
    console.log(`[BORROWING_DETECTION] Found: amount=${amount}, borrowToken=${borrowToken}, collateralToken=${collateralToken}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for borrow token
    if (borrowToken) {
      slots.token = borrowToken;
    } else {
      missingSlots.push('token');
    }
    
    // Check for collateral token
    if (collateralToken) {
      slots.collateralAsset = collateralToken;
    } else {
      missingSlots.push('collateralAsset');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'borrowing',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Lending detection
  if (LANGUAGE_SYNONYMS.lend.some(word => lowerText.includes(word))) {
    const amount = normalizeNumber(text);
    const tokenResult = resolveTokenFromText(text);
    const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
    
    console.log(`[LENDING_DETECTION] Found: amount=${amount}, token=${token}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for token
    if (token) {
      slots.token = token;
      slots.tokenName = token;
    } else {
      missingSlots.push('token');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'lending',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Enhanced Swap detection - handle Portuguese patterns
  if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter')) {
    const amount = normalizeNumber(text);
    
    // Use positional logic to extract fromToken and toToken
    let fromToken: string | null = null;
    let toToken: string | null = null;
    
    // Pattern: "swap de X usdt para" or "trocar X usdt para"
    const deParaMatch = text.match(/\b(?:swap|trocar|converter)\s+(?:de\s+)?[\d,\.]+\s+(\w+)(?:\s+para\s+(\w+)?)?/i);
    if (deParaMatch) {
      const fromTokenResult = resolveTokenFromText(deParaMatch[1]);
      if (fromTokenResult.type === 'exact') {
        fromToken = fromTokenResult.symbol;
      }
      
      if (deParaMatch[2]) {
        const toTokenResult = resolveTokenFromText(deParaMatch[2]);
        if (toTokenResult.type === 'exact') {
          toToken = toTokenResult.symbol;
        }
      }
    }
    
    // Alternative pattern: find tokens after amount
    if (!fromToken) {
      const words = text.split(/\s+/);
      const amountIndex = words.findIndex(word => /[\d,\.]+/.test(word));
      
      if (amountIndex >= 0 && amountIndex + 1 < words.length) {
        const potentialFromToken = words[amountIndex + 1];
        const fromTokenResult = resolveTokenFromText(potentialFromToken);
        if (fromTokenResult.type === 'exact') {
          fromToken = fromTokenResult.symbol;
        }
      }
    }
    
    // Check for incomplete patterns
    const hasParaIncomplete = /\bpara\s*$/i.test(text) || /\bto\s*$/i.test(text);
    
    console.log(`[SWAP_DETECTION] Found: amount=${amount}, fromToken=${fromToken}, toToken=${toToken}, hasParaIncomplete=${hasParaIncomplete}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for fromToken
    if (fromToken) {
      slots.fromToken = fromToken;
    } else {
      missingSlots.push('fromToken');
    }
    
    // Check for toToken - if we have incomplete patterns or no toToken
    if (toToken && !hasParaIncomplete) {
      slots.toToken = toToken;
    } else {
      missingSlots.push('toToken');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'swap',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  return null;
};

// Generate questions for missing slots
      const usdToUsdBorrowingPatterns = [
        /\b(?:tomar|pegar|pedir)\s+(?:emprest[ía]?do?\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+em\s+(\w+)\s+usando\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+em\s+(\w+)/i,
        /\b(?:tomar|pegar|pedir)\s+(?:emprest[ía]?do?\s+)?(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+(?:em|de)\s+(\w+)\s+(?:com|usando)\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+em\s+(\w+)/i
      ];
      
      // Check USD-to-USD patterns (highest priority)
      for (const pattern of usdToUsdBorrowingPatterns) {
        const match = text.match(pattern);
        if (match) {
          const borrowUsdAmount = parseFloat(match[1].replace(',', '.'));
          const borrowTokenResult = resolveTokenFromText(match[2]);
          const collateralUsdAmount = parseFloat(match[3].replace(',', '.'));
          const collateralTokenResult = resolveTokenFromText(match[4]);
          
          if (borrowTokenResult.type === 'exact' && collateralTokenResult.type === 'exact') {
            // Convert both USD amounts to token amounts
            const borrowAmount = usdToToken(borrowUsdAmount, borrowTokenResult.symbol);
            const collateralAmount = usdToToken(collateralUsdAmount, collateralTokenResult.symbol);
            const borrowPrice = getPrice(borrowTokenResult.symbol);
            const collateralPrice = getPrice(collateralTokenResult.symbol);
            
            if (borrowAmount > 0 && collateralAmount > 0 && borrowPrice > 0 && collateralPrice > 0) {
              console.log('🎯 USD-to-USD borrowing pattern detected:', {
                borrowUsdAmount, borrowToken: borrowTokenResult.symbol, borrowAmount,
                collateralUsdAmount, collateralToken: collateralTokenResult.symbol, collateralAmount
              });
              
              // Generate confirmation message for dual USD conversion
              const borrowConfirmationMessage = generateUsdConfirmationMessage(
                borrowUsdAmount, 
                borrowAmount, 
                borrowTokenResult.symbol, 
                'o empréstimo'
              );
              
              const collateralConfirmationMessage = generateUsdConfirmationMessage(
                collateralUsdAmount, 
                collateralAmount, 
                collateralTokenResult.symbol, 
                'o colateral'
              );
              
              const fullConfirmationMessage = `${borrowConfirmationMessage}\n${collateralConfirmationMessage}`;
              
              const slots: any = {
                amount: borrowAmount,
                token: borrowTokenResult.symbol,
                tokenName: borrowTokenResult.symbol,
                collateralAsset: collateralTokenResult.symbol,
                collateralAmount: collateralAmount,
                confirmationMessage: fullConfirmationMessage
              };
              
              return {
                action: 'borrowing',
                slots,
                missingSlots: [],
                isComplete: true
              };
            }
          }
        }
      }
    }

    // PRIORITY 2: Single USD or traditional borrowing detection  
    if (lowerText.includes('tomar emprestado') || lowerText.includes('pegar emprestado') || lowerText.includes('pedir emprestado') || lowerText.includes('tomar emprestimo') || lowerText.includes('tomar') || lowerText.includes('pegar') || lowerText.includes('borrow')) {
      // NEW: High priority patterns for "tomar emprestado X TOKEN com Y usd em Z" format
      const specificCollateralPatterns = [
        /\b(?:tomar|pegar|pedir)\s+emprest[ía]?do?\s+(\d+(?:[.,]\d+)?)\s+(\w+)\s+com\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+em\s+(\w+)/i,
        /\b(?:tomar|pegar|pedir)\s+emprest[ií]mo\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)\s+com\s+(\d+(?:[.,]\d+)?)\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?)\s+em\s+(\w+)/i
      ];
      
      // Check specific collateral patterns first (highest priority)
      for (const pattern of specificCollateralPatterns) {
        const match = text.match(pattern);
        if (match) {
          const borrowAmount = parseFloat(match[1].replace(',', '.'));
          const borrowTokenResult = resolveTokenFromText(match[2]);
          const usdCollateralValue = parseFloat(match[3].replace(',', '.'));
          const collateralTokenResult = resolveTokenFromText(match[4]);
          
          if (borrowTokenResult.type === 'exact' && collateralTokenResult.type === 'exact') {
            // Convert USD collateral value to token amount
            const collateralAmount = usdToToken(usdCollateralValue, collateralTokenResult.symbol);
            const collateralPrice = getPrice(collateralTokenResult.symbol);
            
            if (borrowAmount > 0 && collateralAmount > 0 && collateralPrice > 0) {
              console.log('🎯 Specific USD collateral pattern detected:', {
                borrowAmount, borrowToken: borrowTokenResult.symbol, 
                usdCollateralValue, collateralToken: collateralTokenResult.symbol, collateralAmount
              });
              
              const slots: any = {
                amount: borrowAmount,
                token: borrowTokenResult.symbol,
                tokenName: borrowTokenResult.symbol,
                collateralAsset: collateralTokenResult.symbol,
                collateralAmount: collateralAmount
              };
              
              return {
                action: 'borrowing',
                slots,
                missingSlots: [],
                isComplete: true
              };
            }
          }
        }
      }
      
      // Traditional borrowing patterns
      
      const usdBorrowingPatterns = [
        /\b(?:tomar|pegar|pedir)\s+emprest[ía]?do?\s+(?:de\s+)?(?:\$|\b\d+(?:[.,]\d+)?\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?))\s+(?:em|de)\s+(\w+)(?:\s+(?:com|usando)\s+(\w+)(?:\s+(?:de\s+)?(\d+(?:[.,]\d+)?))?)?/i,
        /\b(?:tomar|pegar|pedir)\s+emprest[ií]mo\s+(?:de\s+)?(?:\$|\b\d+(?:[.,]\d+)?\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?))\s+(?:em|de)\s+(\w+)(?:\s+(?:com|usando)\s+(\w+)(?:\s+(?:de\s+)?(\d+(?:[.,]\d+)?))?)?/i,
        // Pattern for "tomar X usd em Y usando Z"
        /\btomar\s+(?:\$|\b\d+(?:[.,]\d+)?\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?))\s+(?:em|de)\s+(\w+)\s+usando\s+(\w+)/i,
        // Pattern for "tomar X usd em Y com Z" (without emprestado)
        /\b(?:tomar|pegar)\s+(?:\$|\b\d+(?:[.,]\d+)?\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?))\s+(?:em|de)\s+(\w+)\s+(?:com|usando)\s+(\w+)/i
      ];
      
      for (const pattern of usdBorrowingPatterns) {
        const match = text.match(pattern);
        if (match) {
          const borrowTokenResult = resolveTokenFromText(match[1]);
          const collateralTokenResult = match[2] ? resolveTokenFromText(match[2]) : null;
          
          if (borrowTokenResult.type === 'exact') {
            const borrowAmount = usdToToken(usdAmount, borrowTokenResult.symbol);
            const borrowPrice = getPrice(borrowTokenResult.symbol);
            const collateralAmount = match[3] ? parseFloat(match[3].replace(',', '.')) : null;
            
            if (borrowAmount > 0 && borrowPrice > 0) {
              console.log('🎯 USD-based borrowing detected:', {
                usdAmount, borrowToken: borrowTokenResult.symbol, borrowAmount, collateralToken: collateralTokenResult?.symbol, collateralAmount
              });
              
              const slots: any = {
                amount: borrowAmount,
                token: borrowTokenResult.symbol,
                tokenName: borrowTokenResult.symbol,
                originalUsdAmount: usdAmount
              };
              
              const missingSlots: string[] = [];
              
              if (collateralTokenResult?.type === 'exact') {
                slots.collateralAsset = collateralTokenResult.symbol;
                if (collateralAmount) {
                  slots.collateralAmount = collateralAmount;
                } else {
                  // Auto-calculate minimum collateral when we have all required info
                  const prices = priceStore.prices || initialPrices || [];
                  
                  if (prices.length > 0) {
                    try {
                      const minCollateral = calculateRequiredCollateral(
                        borrowTokenResult.symbol,
                        borrowAmount,
                        collateralTokenResult.symbol,
                        prices
                      );
                      slots.collateralAmount = minCollateral;
                      console.log('🎯 Auto-calculated minimum collateral:', minCollateral, collateralTokenResult.symbol);
                    } catch (error) {
                      console.error('Error calculating collateral:', error);
                      missingSlots.push('collateralAmount');
                    }
                  } else {
                    missingSlots.push('collateralAmount');
                  }
                }
              } else {
                slots.collateralAsset = 'USDT';
                // Auto-calculate minimum collateral for USDT
                const prices = priceStore.prices || initialPrices || [];
                
                if (prices.length > 0) {
                  try {
                    const minCollateral = calculateRequiredCollateral(
                      borrowTokenResult.symbol,
                      borrowAmount,
                      'USDT',
                      prices
                    );
                    slots.collateralAmount = minCollateral;
                    console.log('🎯 Auto-calculated minimum USDT collateral:', minCollateral);
                  } catch (error) {
                    console.error('Error calculating USDT collateral:', error);
                    missingSlots.push('collateralAmount');
                  }
                } else {
                  missingSlots.push('collateralAmount');
                }
              }
              
              return {
                action: 'borrowing',
                slots,
                missingSlots,
                isComplete: missingSlots.length === 0
              };
            }
          }
        }
    }
    }
    // USD-based lending detection
    if (lowerText.includes('emprestar') || lowerText.includes('lending') || lowerText.includes('lend') || lowerText.includes('empréstimo')) {
      const usdLendingPatterns = [
        /\b(?:emprestar|lending|lend)\s+(?:de\s+)?(?:\$|\b\d+(?:[.,]\d+)?\s*(?:usd|dólar(?:es)?|dolar(?:es)?|dollar[s]?))\s+(?:em|de)\s+(\w+)/i
      ];
      
      for (const pattern of usdLendingPatterns) {
        const match = text.match(pattern);
        if (match) {
          const tokenResult = resolveTokenFromText(match[1]);
          if (tokenResult.type === 'exact') {
            const tokenAmount = usdToToken(usdAmount, tokenResult.symbol);
            const tokenPrice = getPrice(tokenResult.symbol);
            
            if (tokenAmount > 0 && tokenPrice > 0) {
              console.log('🎯 Complete USD-based lending detected:', {
                usdAmount, token: tokenResult.symbol, tokenAmount
              });
              
              // Generate confirmation message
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
                  tokenName: tokenResult.symbol,
                  originalUsdAmount: usdAmount,
                  confirmationMessage: confirmationMessage
                },
                missingSlots: [],
                isComplete: true
              };
            }
          }
        }
      }
    }

  // First check for swap operations - handle complete requests
  if (LANGUAGE_SYNONYMS.swap.some(word => lowerText.includes(word))) {
    const conversionPattern = createPatternGroup(LANGUAGE_SYNONYMS.conversion);
    const swapPattern = createPatternGroup(LANGUAGE_SYNONYMS.swap);
    
    const swapPatterns = [
      new RegExp(`\\b(${swapPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+(?:${conversionPattern})\\s+(\\w+)`, 'i'),
      new RegExp(`\\b(${swapPattern})\\s+(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+(?:${conversionPattern})\\s+(\\w+)`, 'i')
    ];

    for (const pattern of swapPatterns) {
      const match = text.match(pattern);
      if (match) {
        const amount = normalizeNumber(match[2]); // Use enhanced normalizeNumber
        const fromTokenResult = resolveTokenFromText(match[3]);
        const toTokenResult = resolveTokenFromText(match[4]);
        
        console.log('🎯 Detected complete swap operation:', {
          amount, fromToken: fromTokenResult.symbol, toToken: toTokenResult.symbol
        });
        
        if (fromTokenResult.type === 'exact' && toTokenResult.type === 'exact') {
          return {
            action: 'swap',
            slots: {
              amount,
              fromToken: fromTokenResult.symbol,
              toToken: toTokenResult.symbol
            },
            missingSlots: [],
            isComplete: true
          };
        }
      }
    }
  }
  
  // Enhanced borrowing detection with Portuguese patterns
  if (LANGUAGE_SYNONYMS.borrow.some(word => lowerText.includes(word)) || lowerText.includes('emprestado') || lowerText.includes('emprestimo') || lowerText.includes('borrow')) {
    const amount = normalizeNumber(text);
    
    // Use positional logic to extract the borrowed token
    let token: string | null = null;
    let collateralAmount: number | null = null;
    
    // Enhanced patterns to detect full borrowing expressions with expanded synonyms
    const borrowPattern = createPatternGroup(LANGUAGE_SYNONYMS.borrow);
    const collateralPattern = createPatternGroup(LANGUAGE_SYNONYMS.collateral);
    
    const fullBorrowPatterns = [
      // "tomar emprestado 1 eth com 5000 usdt" (with emprestado)
      new RegExp(`\\b(${borrowPattern})\\s+emprest[ía]?do?\\s+(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+(${collateralPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i'),
      // "tomar emprestimo de 1 eth com 5000 usdt" (with emprestimo)  
      new RegExp(`\\b(${borrowPattern})\\s+emprest[ií]mo\\s+(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+(${collateralPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i'),
      // "tomar 1 eth emprestado com 5000 usdt" (alternative word order)
      new RegExp(`\\b(${borrowPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+emprest[ía]?do?\\s+(${collateralPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i'),
      // "borrow 1 eth with 5000 usdt", "sacar 1 eth usando 5000 usdt"
      new RegExp(`\\b(${borrowPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)\\s+(${collateralPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i')
    ];
    
    for (const pattern of fullBorrowPatterns) {
      const match = text.match(pattern);
      if (match) {
        let borrowTokenIndex, borrowAmountIndex, collateralTokenIndex, collateralAmountIndex;
        
        // For alternative word order pattern "tomar 1 eth emprestado com 5000 usdt"
        if (pattern.source.includes('emprest[ía]?do?\\s+')) {
          borrowAmountIndex = 2;
          borrowTokenIndex = 3;
          collateralAmountIndex = 5;
          collateralTokenIndex = 6;
        } else {
          // Standard patterns "tomar emprestado 1 eth com 5000 usdt"
          borrowAmountIndex = 2;
          borrowTokenIndex = 3;
          collateralAmountIndex = 5;
          collateralTokenIndex = 6;
        }
        
        const borrowTokenResult = resolveTokenFromText(match[borrowTokenIndex]);
        const collateralTokenResult = resolveTokenFromText(match[collateralTokenIndex]);
        
        if (borrowTokenResult.type === 'exact' && collateralTokenResult.type === 'exact') {
          return {
            action: 'borrowing',
            slots: {
              amount: normalizeNumber(match[borrowAmountIndex]),
              token: borrowTokenResult.symbol,
              tokenName: borrowTokenResult.symbol,
              collateralAsset: collateralTokenResult.symbol,
              collateralAmount: normalizeNumber(match[collateralAmountIndex])
            },
            missingSlots: [],
            isComplete: true
          };
        }
      }
    }
    
    // Partial patterns - only amount and token with expanded synonyms
    const partialBorrowPatterns = [
      new RegExp(`\\b(${borrowPattern})\\s+emprest[ía]?do?\\s+(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i'),
      new RegExp(`\\b(${borrowPattern})\\s+emprest[ií]mo\\s+(?:de\\s+)?(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i'),
      new RegExp(`\\b(${borrowPattern})\\s+(\\d+(?:[.,]\\d+)?)\\s+(\\w+)`, 'i')
    ];
    
    for (const pattern of partialBorrowPatterns) {
      const match = text.match(pattern);
      if (match) {
        const tokenResult = resolveTokenFromText(match[3] || match[2]); // Adjust index based on pattern
        if (tokenResult.type === 'exact') {
          token = tokenResult.symbol;
          break;
        }
      }
    }
    
    // Alternative: look for token after the amount
    if (!token && amount > 0) {
      const words = text.split(/\s+/);
      const amountIndex = words.findIndex(word => /[\d,\.]+/.test(word));
      
      if (amountIndex >= 0 && amountIndex + 1 < words.length) {
        const potentialToken = words[amountIndex + 1];
        const tokenResult = resolveTokenFromText(potentialToken);
        if (tokenResult.type === 'exact') {
          token = tokenResult.symbol;
        }
      }
    }
    
    console.log(`[BORROWING_DETECTION] Found: amount=${amount}, token=${token}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for token
    if (token) {
      slots.token = token;
      slots.tokenName = token;
    } else {
      missingSlots.push('token');
    }
    
    // Check for collateral asset in phrases like "usando usdt", "com usdt", "with btc"
    let collateralAsset: string | null = null;
    const collateralPatterns = [
      /\b(?:usando|com|with|via)\s+(\w+)/i,
      /\b(?:colateral|collateral)\s+(?:de|em|of)?\s*(\w+)/i,
      /\b(\w+)\s+(?:como|as)\s+(?:colateral|collateral)/i
    ];
    
    for (const pattern of collateralPatterns) {
      const match = text.match(pattern);
      if (match) {
        const tokenResult = resolveTokenFromText(match[1]);
        if (tokenResult.type === 'exact') {
          collateralAsset = tokenResult.symbol;
          break;
        }
      }
    }
    
    if (collateralAsset) {
      slots.collateralAsset = collateralAsset;
      // Always ask for collateral amount if we have the basic info
      if (amount > 0 && token) {
        missingSlots.push('collateralAmount');
      }
    } else if (amount > 0 && token) {
      // Set default collateral asset to USDT if not specified
      slots.collateralAsset = 'USDT';
      missingSlots.push('collateralAmount');
    }
    
    // Return incomplete if we're missing any info
    if (missingSlots.length > 0) {
      return {
        action: 'borrowing',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Staking detection
  if (LANGUAGE_SYNONYMS.stake.some(word => lowerText.includes(word))) {
    const amount = normalizeNumber(text);
    const tokenResult = resolveTokenFromText(text);
    const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
    
    // Enhanced period detection with more synonyms  
    const timePattern = createPatternGroup(LANGUAGE_SYNONYMS.time);
    const periodMatch = text.match(new RegExp(`(\\d+)\\s*(?:dias?|days?|d)(?:\\s+(?:${timePattern}))?`, 'i'));
    const period = periodMatch ? parseInt(periodMatch[1]) : null;
    
    console.log(`[STAKING_DETECTION] Found: amount=${amount}, token=${token}, period=${period}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for token
    if (token) {
      slots.token = token;
      slots.tokenName = token;
    } else {
      missingSlots.push('token');
    }
    
    // Check for period
    if (period && period > 0) {
      slots.period = period;
    } else {
      missingSlots.push('period');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'staking',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Lending detection
  if (LANGUAGE_SYNONYMS.lend.some(word => lowerText.includes(word))) {
    const amount = normalizeNumber(text);
    const tokenResult = resolveTokenFromText(text);
    const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
    
    console.log(`[LENDING_DETECTION] Found: amount=${amount}, token=${token}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for token
    if (token) {
      slots.token = token;
      slots.tokenName = token;
    } else {
      missingSlots.push('token');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'lending',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  // Enhanced Swap detection - handle Portuguese patterns
  if (lowerText.includes('swap') || lowerText.includes('trocar') || lowerText.includes('converter')) {
    const amount = normalizeNumber(text);
    
    // Use positional logic to extract fromToken and toToken
    let fromToken: string | null = null;
    let toToken: string | null = null;
    
    // Pattern: "swap de X usdt para" or "trocar X usdt para"
    const deParaMatch = text.match(/\b(?:swap|trocar|converter)\s+(?:de\s+)?[\d,\.]+\s+(\w+)(?:\s+para\s+(\w+)?)?/i);
    if (deParaMatch) {
      const fromTokenResult = resolveTokenFromText(deParaMatch[1]);
      if (fromTokenResult.type === 'exact') {
        fromToken = fromTokenResult.symbol;
      }
      
      if (deParaMatch[2]) {
        const toTokenResult = resolveTokenFromText(deParaMatch[2]);
        if (toTokenResult.type === 'exact') {
          toToken = toTokenResult.symbol;
        }
      }
    }
    
    // Alternative pattern: find tokens after amount
    if (!fromToken) {
      const words = text.split(/\s+/);
      const amountIndex = words.findIndex(word => /[\d,\.]+/.test(word));
      
      if (amountIndex >= 0 && amountIndex + 1 < words.length) {
        const potentialFromToken = words[amountIndex + 1];
        const fromTokenResult = resolveTokenFromText(potentialFromToken);
        if (fromTokenResult.type === 'exact') {
          fromToken = fromTokenResult.symbol;
        }
      }
    }
    
    // Check for incomplete patterns
    const hasParaIncomplete = /\bpara\s*$/i.test(text) || /\bto\s*$/i.test(text);
    
    console.log(`[SWAP_DETECTION] Found: amount=${amount}, fromToken=${fromToken}, toToken=${toToken}, hasParaIncomplete=${hasParaIncomplete}`);
    
    const slots: any = {};
    const missingSlots: string[] = [];
    
    // Check for amount
    if (amount > 0) {
      slots.amount = amount;
    } else {
      missingSlots.push('amount');
    }
    
    // Check for fromToken
    if (fromToken) {
      slots.fromToken = fromToken;
    } else {
      missingSlots.push('fromToken');
    }
    
    // Check for toToken - if we have incomplete patterns or no toToken
    if (toToken && !hasParaIncomplete) {
      slots.toToken = toToken;
    } else {
      missingSlots.push('toToken');
    }
    
    if (missingSlots.length > 0) {
      return {
        action: 'swap',
        slots,
        missingSlots,
        isComplete: false
      };
    }
  }
  
  return null;
};

// Generate questions for missing slots
const generateMissingSlotQuestion = (context: OperationContext, attempts: number): string => {
  const missingSlot = context.missingSlots[0];
  
  if (attempts > 0) {
    // Show more helpful message on retry
    switch (missingSlot) {
      case 'amount':
        return `Não consegui identificar o valor. Por favor, responda apenas com o número (ex: 100, 1000, 50.5)`;
      case 'token':
        return `Não consegui identificar o token. Por favor, responda apenas com o símbolo (ex: BTC, ETH, USDT, AVAX)`;
      case 'fromToken':
        return `Não consegui identificar o token de origem. Por favor, responda apenas com o símbolo (ex: USDT, BTC, ETH)`;
      case 'toToken':
        // For retry attempts, exclude the fromToken from examples
        if (context.action === 'swap' && context.slots.fromToken) {
          const fromToken = context.slots.fromToken.toUpperCase();
          const examples = ['BTC', 'ETH', 'USDT', 'AVAX'].filter(token => token !== fromToken).join(', ');
          return `Não consegui identificar o token de destino. Por favor, responda apenas com o símbolo diferente de ${fromToken} (ex: ${examples})`;
        }
        return `Não consegui identificar o token de destino. Por favor, responda apenas com o símbolo (ex: BTC, ETH, USDT, AVAX)`;
      case 'period':
        return `Preciso saber o período. Por favor, responda apenas com o número de dias (ex: 30, 60, 90)`;
      case 'collateralAsset':
        return `Não consegui identificar o ativo para colateral. Por favor, responda apenas com o símbolo (ex: USDT, ETH, BTC)`;
      case 'collateralAmount':
        return `Preciso saber a quantidade de colateral. Por favor, responda apenas com o número.`;
      default:
        return `Por favor, forneça a informação solicitada de forma mais clara.`;
    }
  }
  
  switch (missingSlot) {
    case 'amount':
      return `Qual valor deseja ${context.action === 'swap' ? 'trocar' : context.action === 'staking' ? 'alocar no staking' : context.action === 'lending' ? 'emprestar' : 'tomar emprestado'}?`;
    case 'token':
      return `Qual token deseja ${context.action === 'staking' ? 'alocar no staking' : context.action === 'lending' ? 'emprestar' : 'tomar emprestado'}? (ex: BTC, ETH, USDT)`;
    case 'fromToken':
      return `Qual token deseja trocar? (ex: USDT, BTC, ETH)`;
    case 'toToken':
      // If we have a fromToken, make the question more specific
      if (context.action === 'swap' && context.slots.fromToken) {
        const fromToken = context.slots.fromToken.toUpperCase();
        const examples = ['BTC', 'ETH', 'USDT', 'AVAX'].filter(token => token !== fromToken).join(', ');
        return `Para qual moeda você quer trocar o ${context.slots.fromToken}? (ex: ${examples})`;
      }
      return `Para qual moeda você quer fazer o swap? (ex: AVAX, BTC, ETH)`;
    case 'period':
      return `Por quantos dias deseja fazer o staking?`;
    case 'collateralAsset':
      return `Qual token deseja usar como colateral? (ex: USDT, ETH, BTC)`;
    case 'collateralAmount':
      return `Qual valor de colateral deseja usar?`;
    default:
      return `Por favor, forneça mais detalhes sobre a operação.`;
  }
};

// Parse user answers for specific slot types
const parseTokenAnswer = (text: string): string | null => {
  // Try to extract a token symbol from the user's response
  const tokenResult = resolveTokenFromText(text);
  return tokenResult.type === 'exact' ? tokenResult.symbol : null;
};

const parsePeriodAnswer = (text: string): number | null => {
  // Extract number from text
  const match = text.match(/(\d+)/);
  if (match) {
    const period = parseInt(match[1]);
    return period > 0 ? period : null;
  }
  return null;
};

// Transaction executor
const useTransactionExecutor = () => {
  const { stake } = useStaking();
  const { createLendingPosition } = useLending();
  const { createBorrowingPosition } = useBorrowing();
  const { assets } = useWallet();
  
  const executeSwap = async (command: any, addMessage: (message: any) => void) => {
    // This is handled by the normal transaction confirmation flow
    console.log("Swap execution handled by confirmation dialog");
  };

  const executeStaking = async (command: any, addMessage: (message: any) => void) => {
    try {
      console.log("Executing staking:", command);
      
      // Validate user balance first
      const userAsset = assets.find(asset => asset.symbol === command.token);
      
      if (!userAsset) {
        const tokenResult = resolveTokenFromText(command.token);
        const resolvedSymbol = tokenResult.type === 'exact' ? tokenResult.symbol : command.token;
        
        const errorMessage = {
          id: Date.now().toString(),
          text: `❌ Saldo insuficiente para realizar esta operação. Você não possui ${resolvedSymbol} em sua carteira.`,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(errorMessage);
        return;
      }

      const validation = validateFinancialBalance(userAsset.amount, command.amount, 'staking');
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

      // Get proper APY from staking config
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
      
      // This should now use the BorrowingConfirmationDialog instead
      // The actual execution happens in the dialog
      console.log("Borrowing should be handled by BorrowingConfirmationDialog");
      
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

// Helper function to extract insurance data from Alfred's response
const extractInsuranceDataFromResponse = (responseText: string): any => {
  try {
    const match = responseText.match(/INSURANCE_INTENT:\s*({.*?})/);
    if (match) {
      return JSON.parse(match[1]);
    }
  } catch (error) {
    console.error('Error parsing insurance data from response:', error);
  }
  return null;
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
  const [pendingBlockchainInsurance, setPendingBlockchainInsurance] = useState<any>(null);
  const [pendingP2PInsurance, setPendingP2PInsurance] = useState<any>(null);
  const [tokenDisambiguation, setTokenDisambiguation] = useState<TokenDisambiguation | null>(null);
  const [awaitingSlot, setAwaitingSlot] = useState<{context: OperationContext, question: string, attempts: number} | null>(null);
  
  const { executeSwap, executeStaking, executeLending, executeBorrowing } = useTransactionExecutor();
  const { assets, lendingPositions, borrowingPositions, stakingPositions } = useWallet();
  const { executeTrade } = useTradeActions();

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  // Helper function to get action description in Portuguese
  const getActionDescription = (command: any): string => {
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
            toAmount: 0, // Will be calculated by the trade system
            fee: 0.01, // Default fee
            price: 1, // Will be calculated
            availableBalance: 0 // Will be calculated
          };
          
          console.log("Executing trade with details:", tradeDetails);
          await executeTrade(tradeDetails);
        } else if (command.action === 'staking') {
          await executeStaking(command, addMessage);
        } else if (command.action === 'lending') {
          await executeLending(command, addMessage);
        } else if (command.action === 'borrowing') {
          await executeBorrowing(command, addMessage);
        }
      },
      onCancel: () => {
        setPendingConfirmation(null);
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
      console.log("Processing user message:", text);
      
      // SAFEGUARD: Check if user is starting a new operation while we're awaiting a slot
      const hasNewAction = /\b(swap|trocar|staking|emprestar|emprestimo|tomar emprestado|pegar emprestado|pedir emprestado|seguro|converter)\b/i.test(text);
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
        if (missingSlot === 'amount') {
          const amount = normalizeNumber(text);
          if (amount > 0) {
            slotValue = amount;
            success = true;
          }
        } else if (missingSlot === 'token') {
          slotValue = parseTokenAnswer(text);
          success = !!slotValue;
        } else if (missingSlot === 'fromToken') {
          slotValue = parseTokenAnswer(text);
          success = !!slotValue;
        } else if (missingSlot === 'toToken') {
          slotValue = parseTokenAnswer(text);
          // Check for same-token swap prevention
          if (slotValue && operationContext?.action === 'swap' && operationContext.slots.fromToken) {
            if (slotValue.toUpperCase() === operationContext.slots.fromToken.toUpperCase()) {
              console.log('🚫 Same-token swap detected, asking for different token');
              const assistantMessage: Message = {
                id: `msg-${Date.now()}`,
                text: `Não é possível fazer swap de ${operationContext.slots.fromToken} para ${slotValue}. Por favor, escolha uma moeda diferente para receber (ex: AVAX, ETH, USDT)`,
                isUser: false,
                timestamp: new Date(),
              };
              setMessages(prev => [...prev, assistantMessage]);
              setIsLoading(false);
              return; // Don't proceed, ask again
            }
          }
          success = !!slotValue;
        } else if (missingSlot === 'period') {
          slotValue = parsePeriodAnswer(text);
          success = !!slotValue;
        } else if (missingSlot === 'collateralAsset') {
          slotValue = parseTokenAnswer(text);
          success = !!slotValue;
        } else if (missingSlot === 'collateralAmount') {
          const amount = normalizeNumber(text);
          if (amount > 0) {
            // Always proceed to dialog - let the dialog handle validation
            slotValue = amount;
            success = true;
          }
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
            // Operation is complete!
            console.log(`[SLOT] Operation complete, showing confirmation`);
            
            const completeCommand = {
              action: awaitingSlot.context.action,
              ...updatedSlots
            };
            
            if (completeCommand.action === 'borrowing') {
              // For borrowing, use the BorrowingConfirmationDialog
              console.log("Setting pending borrowing intent from slot-filling:", completeCommand);
              setPendingBorrowingIntent({
                token: updatedSlots.token,
                amount: updatedSlots.amount,
                collateralAsset: updatedSlots.collateralAsset,
                collateralAmount: updatedSlots.collateralAmount,
                originalUsdAmount: updatedSlots.originalUsdAmount
              });
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Abrindo confirmação de empréstimo...",
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
            } else {
              // For other actions, use the transaction confirmation dialog
              const confirmation = createTransactionConfirmation(completeCommand);
              setPendingConfirmation(confirmation);
              
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Perfeito! Vou abrir o diálogo de confirmação com os detalhes completos.",
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
            }
          } else {
            // Still have missing slots, continue asking
            console.log(`[SLOT] Still missing slots: ${remainingMissingSlots.join(', ')}`);
            
            const updatedContext = {
              ...awaitingSlot.context,
              slots: updatedSlots,
              missingSlots: remainingMissingSlots
            };
            
            let nextQuestion = generateMissingSlotQuestion(updatedContext, 0);
            
            // For collateralAmount, include calculated minimum and user balance
            if (remainingMissingSlots[0] === 'collateralAmount') {
              const prices = priceStore.prices || initialPrices;
              const minCollateral = calculateRequiredCollateral(
                updatedSlots.amount,
                updatedSlots.token,
                updatedSlots.collateralAsset,
                prices
              );
              const userAsset = assets.find(asset => asset.symbol === updatedSlots.collateralAsset);
              const userBalance = userAsset ? userAsset.amount : 0;
              
              nextQuestion = `Qual valor de ${updatedSlots.collateralAsset} deseja usar como colateral para tomar ${updatedSlots.amount} ${updatedSlots.token}?\n\n• Mínimo necessário: ${minCollateral.toFixed(6)} ${updatedSlots.collateralAsset}\n• Seu saldo disponível: ${userBalance.toFixed(6)} ${updatedSlots.collateralAsset}\n\nResponda apenas com o número.`;
            }
            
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
      
      // PRIORITY 1: Check for USD-based operations FIRST
      const usdOp = detectUsdOperations(text);
      if (usdOp) {
        console.log(`[USD_OPERATION] Detected USD operation:`, usdOp);
        
        // Show confirmation message if available
        if (usdOp.slots.confirmationMessage) {
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: usdOp.slots.confirmationMessage,
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
          
          // Then open the appropriate dialog after showing confirmation
          setTimeout(() => {
            if (usdOp.action === 'borrowing') {
              console.log("Complete USD borrowing operation detected, opening dialog");
              setPendingBorrowingIntent({
                token: usdOp.slots.token,
                amount: usdOp.slots.amount,
                collateralAsset: usdOp.slots.collateralAsset,
                collateralAmount: usdOp.slots.collateralAmount
              });
            } else if (usdOp.action === 'swap') {
              console.log("Complete USD swap operation detected, dispatching event");
              window.dispatchEvent(new CustomEvent('open-swap-dialog', {
                detail: {
                  fromToken: usdOp.slots.fromToken,
                  toToken: usdOp.slots.toToken,
                  amount: usdOp.slots.amount
                }
              }));
            } else if (usdOp.action === 'lending') {
              console.log("Complete USD lending operation detected, dispatching event");
              window.dispatchEvent(new CustomEvent('open-lending-dialog', {
                detail: {
                  token: usdOp.slots.token,
                  amount: usdOp.slots.amount
                }
              }));
            } else if (usdOp.action === 'staking') {
              console.log("Complete USD staking operation detected, dispatching event");
              window.dispatchEvent(new CustomEvent('open-staking-dialog', {
                detail: {
                  selectedAsset: usdOp.slots.token,
                  amount: usdOp.slots.amount
                }
              }));
            }
          }, 500); // Small delay to show confirmation message first
          
          setIsLoading(false);
          return;
        }
      }

      // PRIORITY 2: Check for regular operations if no USD operation was detected
      const incompleteOp = detectIncompleteOperation(text);
      if (incompleteOp) {
        console.log(`[OPERATION] Detected operation:`, incompleteOp);
        
        // Handle complete operations immediately
        if (incompleteOp.isComplete) {
          // Check if this is a USD-based operation with confirmation message
          if (incompleteOp.slots.confirmationMessage) {
            console.log("USD-based operation detected, showing confirmation message first");
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: incompleteOp.slots.confirmationMessage,
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            
            // Then open the appropriate dialog after showing confirmation
            setTimeout(() => {
              if (incompleteOp.action === 'borrowing') {
                console.log("Complete USD borrowing operation detected, opening dialog");
                setPendingBorrowingIntent({
                  token: incompleteOp.slots.token,
                  amount: incompleteOp.slots.amount,
                  collateralAsset: incompleteOp.slots.collateralAsset,
                  collateralAmount: incompleteOp.slots.collateralAmount
                });
              } else if (incompleteOp.action === 'swap') {
                console.log("Complete USD swap operation detected, dispatching event");
                window.dispatchEvent(new CustomEvent('open-swap-dialog', {
                  detail: {
                    fromToken: incompleteOp.slots.fromToken,
                    toToken: incompleteOp.slots.toToken,
                    amount: incompleteOp.slots.amount
                  }
                }));
              } else if (incompleteOp.action === 'lending') {
                console.log("Complete USD lending operation detected, dispatching event");
                window.dispatchEvent(new CustomEvent('open-lending-dialog', {
                  detail: {
                    token: incompleteOp.slots.token,
                    amount: incompleteOp.slots.amount
                  }
                }));
              } else if (incompleteOp.action === 'staking') {
                // Staking already dispatches its event in the detection phase
                console.log("USD staking operation confirmed, event already dispatched");
              }
            }, 500); // Small delay to show confirmation message first
            
            setIsLoading(false);
            return;
          }
          
          // Handle non-USD complete operations (borrowing only for now)
          if (incompleteOp.action === 'borrowing') {
            console.log("Complete borrowing operation detected, opening dialog immediately");
            setPendingBorrowingIntent({
              token: incompleteOp.slots.token,
              amount: incompleteOp.slots.amount,
              collateralAsset: incompleteOp.slots.collateralAsset,
              collateralAmount: incompleteOp.slots.collateralAmount
            });
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Abrindo confirmação de empréstimo...",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            
            setIsLoading(false);
            return;
          }
        }
        
        // Handle incomplete operations with slot-filling
        if (!incompleteOp.isComplete) {
          console.log(`[SLOT] Incomplete operation, missing: ${incompleteOp.missingSlots.join(', ')}`);
          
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
      }

      // Call Alfred AI service
      const response = await queryAlfred(text);

      // Try to parse JSON response for structured actions
      let parsedCommand = null;
      try {
        const responseStr = typeof response === 'string' ? response : response?.reply || '';
        if (responseStr) {
          const jsonMatch = responseStr.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsedCommand = JSON.parse(jsonMatch[0]);
            console.log("Parsed command from response:", parsedCommand);
          }
        }
      } catch (e) {
        // Not JSON, continue normally
      }

      if (parsedCommand && parsedCommand.action) {
        console.log("Processing parsed command:", parsedCommand);
        
        // VALIDATION: Check if the parsed command has all required fields before opening dialogs
        let isCommandComplete = true;
        const missingFields: string[] = [];
        
        if (parsedCommand.action === 'swap') {
          if (!parsedCommand.amount || parsedCommand.amount <= 0) {
            missingFields.push('amount');
            isCommandComplete = false;
          }
          if (!parsedCommand.fromToken) {
            missingFields.push('fromToken');
            isCommandComplete = false;
          }
          if (!parsedCommand.toToken) {
            missingFields.push('toToken');
            isCommandComplete = false;
          }
        } else if (parsedCommand.action === 'staking') {
          if (!parsedCommand.amount || parsedCommand.amount <= 0) {
            missingFields.push('amount');
            isCommandComplete = false;
          }
          if (!parsedCommand.token) {
            missingFields.push('token');
            isCommandComplete = false;
          }
          if (!parsedCommand.period || parsedCommand.period <= 0) {
            missingFields.push('period');
            isCommandComplete = false;
          }
        } else if (parsedCommand.action === 'lending') {
          if (!parsedCommand.amount || parsedCommand.amount <= 0) {
            missingFields.push('amount');
            isCommandComplete = false;
          }
          if (!parsedCommand.token) {
            missingFields.push('token');
            isCommandComplete = false;
          }
        } else if (parsedCommand.action === 'borrowing' || parsedCommand.action === 'borrow') {
          if (!parsedCommand.amount || parsedCommand.amount <= 0) {
            missingFields.push('amount');
            isCommandComplete = false;
          }
          if (!parsedCommand.token) {
            missingFields.push('token');
            isCommandComplete = false;
          }
          if (!parsedCommand.collateral && !parsedCommand.collateralAsset) {
            missingFields.push('collateralAsset');
            isCommandComplete = false;
          }
        }
        
        // If command is incomplete, start slot-filling instead of opening dialog
        if (!isCommandComplete) {
          console.log(`[VALIDATION] Command incomplete, missing: ${missingFields.join(', ')}`);
          
          // Create operation context from parsed command and missing fields
          const validationContext: OperationContext = {
            action: parsedCommand.action === 'borrow' ? 'borrowing' : parsedCommand.action,
            slots: {
              ...(parsedCommand.amount > 0 && { amount: parsedCommand.amount }),
              ...(parsedCommand.token && { token: parsedCommand.token, tokenName: parsedCommand.token }),
              ...(parsedCommand.fromToken && { fromToken: parsedCommand.fromToken }),
              ...(parsedCommand.toToken && { toToken: parsedCommand.toToken }),
              ...(parsedCommand.period > 0 && { period: parsedCommand.period }),
              ...((parsedCommand.collateral || parsedCommand.collateralAsset) && { 
                collateralAsset: parsedCommand.collateral || parsedCommand.collateralAsset 
              })
            },
            missingSlots: missingFields,
            isComplete: false
          };
          
          // Start slot-filling
          const question = generateMissingSlotQuestion(validationContext, 0);
          setAwaitingSlot({
            context: validationContext,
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
        
        // Command is complete, proceed with dialogs
        // Route to appropriate dialog based on action
        if (parsedCommand.action === 'borrowing' || parsedCommand.action === 'borrow') {
          console.log("Setting pending borrowing intent:", parsedCommand);
          setPendingBorrowingIntent({
            token: parsedCommand.token,
            amount: parsedCommand.amount,
            collateralAsset: parsedCommand.collateral || parsedCommand.collateralAsset,
            collateralAmount: parsedCommand.collateralAmount
          });
          
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: "Abrindo confirmação de empréstimo...",
            isUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, assistantMessage]);
        } else if (['swap', 'staking', 'lending'].includes(parsedCommand.action)) {
          // Add balance validation specifically for swap operations
          if (parsedCommand.action === 'swap') {
            console.log('🔍 Validating balance for swap operation:', parsedCommand);
            
            const userAsset = assets.find(a => a.symbol === parsedCommand.fromToken || a.symbol === parsedCommand.token);
            const availableBalance = userAsset?.amount || 0;
            const requestedAmount = parsedCommand.amount || 0;
            const fromToken = parsedCommand.fromToken || parsedCommand.token;
            const toToken = parsedCommand.toToken;
            
            if (availableBalance < requestedAmount) {
              console.log('⚠️ Insufficient balance in fallback parser:', { 
                requested: requestedAmount, 
                available: availableBalance, 
                token: fromToken 
              });
              
                // Simple error message without suggestions
                let suggestionMessage = `⚠️ Você solicitou trocar ${requestedAmount.toFixed(6)} ${fromToken}, mas possui apenas ${availableBalance.toFixed(6)} ${fromToken}.`;
              const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: suggestionMessage,
                isUser: false,
                timestamp: new Date()
              };
              setMessages(prev => [...prev, assistantMessage]);
              setIsLoading(false);
              return;
            }
            
            // Balance is sufficient, proceed with confirmation
            console.log('✅ Balance sufficient for swap in fallback parser');
          }
          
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
        
        // Borrowing fallback parser - enhanced with inline collateral amount extraction
        else if (originalText.includes('tomar emprestado') || originalText.includes('pegar emprestado') || originalText.includes('pedir emprestado') || originalText.includes('borrowing')) {
          const amount = normalizeNumber(text);
          
          // Extract tokens and collateral amounts using advanced parsing
          const words = text.split(/\s+/);
          let borrowToken = null;
          let collateralToken = null;
          let collateralAmount = null;
          
          // Look for pattern like "tomar emprestado 1 eth com/usando 5000 usdt"
          for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const tokenResult = resolveTokenFromText(word);
            const token = tokenResult.type === 'exact' ? tokenResult.symbol : null;
            
            if (token) {
              if (!borrowToken) {
                borrowToken = token;
              } else if (!collateralToken) {
                // Check if this token is mentioned after "com/usando/with"
                const prevWords = words.slice(Math.max(0, i-3), i).map(w => w.toLowerCase());
                if (prevWords.includes('com') || prevWords.includes('usando') || prevWords.includes('with')) {
                  collateralToken = token;
                  
                  // Look for a number near this collateral token
                  for (let j = Math.max(0, i-2); j <= Math.min(words.length-1, i+2); j++) {
                    const nearbyNumber = normalizeNumber(words[j]);
                    if (nearbyNumber > 0 && j !== i) {
                      collateralAmount = nearbyNumber;
                      break;
                    }
                  }
                }
              }
            }
          }
          
          console.log(`[FALLBACK] Borrowing parser: amount=${amount}, borrowToken=${borrowToken}, collateralToken=${collateralToken}, collateralAmount=${collateralAmount}`);
          
          if (amount > 0 && borrowToken && collateralToken && collateralAmount) {
            // Complete borrowing intent with collateral amount - open dialog directly
            console.log("Creating complete borrowing intent with collateral amount");
            localCommand = {
              action: 'borrowing',
              token: borrowToken,
              amount: amount,
              collateral: collateralToken,
              collateralAmount: collateralAmount,
              details: {
                tokenName: borrowToken,
                collateralName: collateralToken
              }
            };
          } else if (amount > 0 && borrowToken && collateralToken) {
            // Complete borrowing intent without collateral amount - open dialog with minimum
            console.log("Creating borrowing intent without collateral amount");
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
            // Missing collateral - this will trigger slot-filling via detectIncompleteOperation
            console.log("Borrowing detected but missing collateral - will be handled by slot-filling");
            // Let detectIncompleteOperation handle this case
          }
        }
        
        // If we found a local command, process it
        if (localCommand) {
          console.log("Processing local fallback command:", localCommand);
          
          if (localCommand.action === 'borrowing') {
            console.log("Setting pending borrowing intent from fallback:", localCommand);
            setPendingBorrowingIntent({
              token: localCommand.token,
              amount: localCommand.amount,
              collateralAsset: localCommand.collateral,
              collateralAmount: localCommand.collateralAmount
            });
            
            const assistantMessage: Message = {
              id: (Date.now() + 1).toString(),
              text: "Abrindo confirmação de empréstimo...",
              isUser: false,
              timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
          } else {
            // Add balance validation specifically for swap operations from fallback parser
            if (localCommand.action === 'swap') {
              console.log('🔍 Validating balance for fallback swap operation:', localCommand);
              
              const userAsset = assets.find(a => a.symbol === localCommand.fromToken || a.symbol === localCommand.token);
              const availableBalance = userAsset?.amount || 0;
              const requestedAmount = localCommand.amount || 0;
              const fromToken = localCommand.fromToken || localCommand.token;
              const toToken = localCommand.toToken;
              
              if (availableBalance < requestedAmount) {
                console.log('⚠️ Insufficient balance in localCommand fallback:', { 
                  requested: requestedAmount, 
                  available: availableBalance, 
                  token: fromToken 
                });
                
                  // Simple error message without suggestions
                  let suggestionMessage = `⚠️ Você solicitou trocar ${requestedAmount.toFixed(6)} ${fromToken}, mas possui apenas ${availableBalance.toFixed(6)} ${fromToken}.`;
                const assistantMessage: Message = {
                  id: (Date.now() + 1).toString(),
                  text: suggestionMessage,
                  isUser: false,
                  timestamp: new Date()
                };
                setMessages(prev => [...prev, assistantMessage]);
                setIsLoading(false);
                return;
              }
              
              // Balance is sufficient, proceed with confirmation
              console.log('✅ Balance sufficient for swap in localCommand fallback');
            }
            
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
    pendingBlockchainInsurance,
    pendingP2PInsurance,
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
    setPendingBlockchainInsurance,
    setPendingP2PInsurance,
    addMessage
  };
};
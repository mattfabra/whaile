
import { ConversationMemory } from "./conversationMemory";
import { WalletSummary } from "./walletIntegration";
import { getTokenSymbol } from "./utils";

export interface UserIntention {
  type: 'greeting' | 'buy' | 'sell' | 'swap' | 'stake' | 'portfolio' | 'confirmation' | 'crypto_response' | 'amount_response' | 'help' | 'incomplete_command' | 'unknown';
  confidence: number;
  targetCrypto?: string;
  amount?: string;
  sourceCrypto?: string;
  isComplete: boolean;
  missingInfo: string[];
  rawMessage: string;
}

/**
 * Detecta a intenção do usuário baseado na mensagem, contexto e dados da carteira
 */
export function detectUserIntention(
  message: string,
  memory: ConversationMemory,
  walletData: WalletSummary
): UserIntention {
  const cleanMessage = message.trim().toLowerCase();
  
  console.log("🔍 Analisando intenção:", { message: cleanMessage, memory, walletData });
  
  // 1. Verificar saudações
  if (isGreeting(cleanMessage)) {
    return {
      type: 'greeting',
      confidence: 0.95,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }
  
  // 2. Verificar confirmações
  if (memory.conversationFlow.isWaitingForConfirmation && isConfirmation(cleanMessage)) {
    return {
      type: 'confirmation',
      confidence: 0.9,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }
  
  // 3. Verificar resposta simples de crypto
  if (memory.conversationFlow.isWaitingForCrypto) {
    const cryptoResponse = detectCryptoResponse(cleanMessage);
    if (cryptoResponse) {
      return {
        type: 'crypto_response',
        confidence: 0.85,
        targetCrypto: cryptoResponse,
        isComplete: memory.pendingAction.amount !== null,
        missingInfo: memory.pendingAction.amount ? [] : ['amount'],
        rawMessage: message
      };
    }
  }
  
  // 4. Verificar resposta de valor
  if (memory.conversationFlow.isWaitingForAmount) {
    const amountResponse = detectAmountResponse(cleanMessage);
    if (amountResponse) {
      return {
        type: 'amount_response',
        confidence: 0.85,
        amount: amountResponse.amount,
        sourceCrypto: amountResponse.sourceCrypto,
        targetCrypto: memory.pendingAction.targetCrypto || undefined,
        isComplete: true,
        missingInfo: [],
        rawMessage: message
      };
    }
  }
  
  // 5. Verificar comandos de compra
  const buyIntention = detectBuyIntention(cleanMessage, memory, walletData);
  if (buyIntention.confidence > 0.5) {
    return buyIntention;
  }
  
  // 6. Verificar outros comandos
  if (/vend[ae]r?/i.test(cleanMessage)) {
    return {
      type: 'sell',
      confidence: 0.7,
      isComplete: false,
      missingInfo: ['crypto', 'amount'],
      rawMessage: message
    };
  }
  
  if (/portfolio|carteira|saldo|quanto.*tenho/i.test(cleanMessage)) {
    return {
      type: 'portfolio',
      confidence: 0.8,
      isComplete: true,
      missingInfo: [],
      rawMessage: message
    };
  }
  
  if (/staking|stake/i.test(cleanMessage)) {
    return {
      type: 'stake',
      confidence: 0.7,
      isComplete: false,
      missingInfo: ['crypto', 'amount'],
      rawMessage: message
    };
  }
  
  // 7. Comandos incompletos com contexto
  if (/compr[ae]r?|invest[ae]r?/i.test(cleanMessage)) {
    return {
      type: 'incomplete_command',
      confidence: 0.6,
      isComplete: false,
      missingInfo: ['crypto', 'amount'],
      rawMessage: message
    };
  }
  
  return {
    type: 'unknown',
    confidence: 0.3,
    isComplete: false,
    missingInfo: [],
    rawMessage: message
  };
}

function isGreeting(message: string): boolean {
  return /^(oi|olá|eae|e ai|ola|hey|hi|hello|bom dia|boa tarde|boa noite)$/i.test(message);
}

function isConfirmation(message: string): boolean {
  return /^(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale)$/i.test(message);
}

function detectCryptoResponse(message: string): string | null {
  const cryptoMatch = message.match(/^(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)$/i);
  return cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
}

function detectAmountResponse(message: string): { amount: string; sourceCrypto?: string } | null {
  // Detectar padrões como "10.000 USDT", "R$ 5000", "usar 2000 DAI"
  const amountCryptoMatch = message.match(/(?:usar\s+)?([0-9,.]+)\s+(usdt|dai|btc|ethereum|eth|solana|usdc)/i);
  if (amountCryptoMatch) {
    return {
      amount: amountCryptoMatch[1].replace(/[,.]/g, ''),
      sourceCrypto: getTokenSymbol(amountCryptoMatch[2])
    };
  }
  
  const reaisMatch = message.match(/(?:r\$\s*)?([0-9,.]+)(?:\s*reais?)?/i);
  if (reaisMatch) {
    return {
      amount: reaisMatch[1].replace(/[,.]/g, '')
    };
  }
  
  return null;
}

function detectBuyIntention(
  message: string,
  memory: ConversationMemory,
  walletData: WalletSummary
): UserIntention {
  const isBuyCommand = /compr[ae]r?|adquir[ae]r?|invest[ae]r?|peg[ae]r?|aplic[ae]r?/i.test(message);
  
  if (!isBuyCommand) {
    return { type: 'unknown', confidence: 0, isComplete: false, missingInfo: [], rawMessage: message };
  }
  
  // Extrair informações do comando
  const cryptoMatch = message.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i);
  const targetCrypto = cryptoMatch ? getTokenSymbol(cryptoMatch[1]) : null;
  
  const amountMatch = message.match(/([0-9,.]+)\s*(usdt|dai|btc|eth|reais?|r\$)?/i);
  const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;
  
  const sourceCryptoMatch = message.match(/(?:usar?|com|usando)\s+(?:[0-9,.]+\s+)?(usdt|dai|btc|eth)/i);
  const sourceCrypto = sourceCryptoMatch ? getTokenSymbol(sourceCryptoMatch[1]) : null;
  
  // Detectar "todo saldo"
  const fullBalanceMatch = message.match(/(?:todo|toda|tudo).*(?:saldo|que tenho).*(?:de\s+)?(usdt|dai|btc|eth)/i);
  const isFullBalance = !!fullBalanceMatch;
  const fullBalanceCrypto = fullBalanceMatch ? getTokenSymbol(fullBalanceMatch[1]) : null;
  
  const missingInfo: string[] = [];
  if (!targetCrypto) missingInfo.push('crypto');
  if (!amount && !isFullBalance) missingInfo.push('amount');
  
  return {
    type: 'buy',
    confidence: 0.8,
    targetCrypto: targetCrypto || undefined,
    amount: isFullBalance ? 'all' : amount || undefined,
    sourceCrypto: fullBalanceCrypto || sourceCrypto || undefined,
    isComplete: missingInfo.length === 0,
    missingInfo,
    rawMessage: message
  };
}

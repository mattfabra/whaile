
import { ConversationMemory, getRecentlyMentionedCrypto, getRecentlyMentionedAmount, hasCompleteActionInfo } from "./conversationMemory";
import { WalletSummary } from "./walletIntegration";

export interface UserIntention {
  action: string;
  targetCrypto: string | null;
  amount: string | null;
  sourceCrypto: string | null;
  confidence: number;
  needsMoreInfo: boolean;
  context: {
    isFollowUp: boolean;
    previouslyAskedFor: string | null;
    hasWalletBalance: boolean;
    conversationState: 'new' | 'continuing' | 'completing';
  };
}

/**
 * MELHORADO: Detecta intenção do usuário com base no contexto conversacional
 */
export function detectUserIntention(
  userMessage: string,
  memory: ConversationMemory,
  walletData: WalletSummary
): UserIntention {
  const message = userMessage.toLowerCase().trim();
  
  console.log("🎯 Detecting intention for:", message);
  console.log("🧠 Memory context:", {
    actionInProgress: memory.conversationFlow.actionInProgress,
    waitingForCrypto: memory.conversationFlow.isWaitingForCrypto,
    waitingForAmount: memory.conversationFlow.isWaitingForAmount,
    pendingAction: memory.pendingAction
  });
  
  const intention: UserIntention = {
    action: 'UNKNOWN',
    targetCrypto: null,
    amount: null,
    sourceCrypto: null,
    confidence: 0,
    needsMoreInfo: true,
    context: {
      isFollowUp: false,
      previouslyAskedFor: null,
      hasWalletBalance: walletData.hasBalance,
      conversationState: 'new'
    }
  };
  
  // CRÍTICO: Se estamos esperando uma resposta específica, processar como follow-up
  if (memory.conversationFlow.isWaitingForCrypto) {
    intention.context.isFollowUp = true;
    intention.context.previouslyAskedFor = 'crypto';
    intention.context.conversationState = 'continuing';
    
    // Se usuário mencionou crypto, usar a ação em progresso
    const mentionedCrypto = getRecentlyMentionedCrypto(memory);
    if (mentionedCrypto && memory.conversationFlow.actionInProgress) {
      intention.action = memory.conversationFlow.actionInProgress;
      intention.targetCrypto = mentionedCrypto;
      intention.confidence = 0.9;
      
      // Se já temos crypto e ação, só falta amount
      if (memory.pendingAction.amount) {
        intention.amount = memory.pendingAction.amount;
        intention.needsMoreInfo = false;
        intention.context.conversationState = 'completing';
      } else {
        intention.needsMoreInfo = true; // Precisa do amount
      }
      
      console.log("✅ Follow-up: crypto provided for action", intention.action);
      return intention;
    }
  }
  
  if (memory.conversationFlow.isWaitingForAmount) {
    intention.context.isFollowUp = true;
    intention.context.previouslyAskedFor = 'amount';
    intention.context.conversationState = 'continuing';
    
    const mentionedAmount = getRecentlyMentionedAmount(memory);
    if (mentionedAmount && memory.pendingAction.type) {
      intention.action = memory.pendingAction.type;
      intention.targetCrypto = memory.pendingAction.targetCrypto;
      intention.amount = mentionedAmount;
      intention.confidence = 0.9;
      intention.needsMoreInfo = false;
      intention.context.conversationState = 'completing';
      
      console.log("✅ Follow-up: amount provided for action", intention.action);
      return intention;
    }
  }
  
  // MELHORADO: Detectar ações explícitas na mensagem
  if (/stak[ei]ng?|aplicar|render|juros|ganhar.*juros/i.test(message)) {
    intention.action = 'STAKE';
    intention.confidence = 0.8;
    intention.context.conversationState = 'new';
    
    // Verificar se já temos crypto mencionada
    const cryptoMention = extractCryptoFromMessage(message) || getRecentlyMentionedCrypto(memory);
    if (cryptoMention) {
      intention.targetCrypto = cryptoMention;
      intention.confidence = 0.9;
    }
    
    // Verificar se já temos amount
    const amountMention = extractAmountFromMessage(message) || getRecentlyMentionedAmount(memory);
    if (amountMention) {
      intention.amount = amountMention;
    }
    
    // Verificar se temos info completa
    if (intention.targetCrypto && intention.amount) {
      intention.needsMoreInfo = false;
      intention.context.conversationState = 'completing';
    } else if (intention.targetCrypto) {
      intention.needsMoreInfo = true; // Falta amount
    } else {
      intention.needsMoreInfo = true; // Falta crypto
    }
    
    console.log("🎯 STAKE action detected:", intention);
    return intention;
  }
  
  // Detectar outras ações...
  if (/compr[ae]r?|invest[ae]r?|adquir[ae]r?|pegar/i.test(message)) {
    intention.action = 'BUY';
    intention.confidence = 0.8;
    // ... similar logic
  }
  
  if (/vend[ae]r?/i.test(message)) {
    intention.action = 'SELL';
    intention.confidence = 0.8;
    // ... similar logic
  }
  
  // NOVO: Se temos apenas uma crypto mencionada sem ação clara
  if (intention.action === 'UNKNOWN') {
    const cryptoOnly = extractCryptoFromMessage(message);
    if (cryptoOnly && memory.conversationFlow.actionInProgress) {
      // Assumir que é continuação da ação anterior
      intention.action = memory.conversationFlow.actionInProgress;
      intention.targetCrypto = cryptoOnly;
      intention.confidence = 0.8;
      intention.context.isFollowUp = true;
      intention.context.conversationState = 'continuing';
      
      if (memory.pendingAction.amount) {
        intention.amount = memory.pendingAction.amount;
        intention.needsMoreInfo = false;
        intention.context.conversationState = 'completing';
      }
      
      console.log("🔄 Continuing previous action with new crypto:", intention);
      return intention;
    }
  }
  
  console.log("❓ Final intention:", intention);
  return intention;
}

/**
 * MELHORADO: Extrai crypto da mensagem
 */
function extractCryptoFromMessage(message: string): string | null {
  const cryptoPatterns = [
    { pattern: /bitcoin|btc/i, symbol: 'BTC' },
    { pattern: /ethereum|eth/i, symbol: 'ETH' },
    { pattern: /solana|sol/i, symbol: 'SOL' },
    { pattern: /avalanche|avax/i, symbol: 'AVAX' },
    { pattern: /cardano|ada/i, symbol: 'ADA' },
    { pattern: /polygon|matic/i, symbol: 'MATIC' },
    { pattern: /polkadot|dot/i, symbol: 'DOT' },
    { pattern: /chainlink|link/i, symbol: 'LINK' },
    { pattern: /ripple|xrp/i, symbol: 'XRP' }
  ];
  
  for (const { pattern, symbol } of cryptoPatterns) {
    if (pattern.test(message)) {
      return symbol;
    }
  }
  
  return null;
}

/**
 * Extrai amount da mensagem
 */
function extractAmountFromMessage(message: string): string | null {
  const amountMatch = message.match(/([0-9,.]+)(?:\s*(?:reais?|r\$|usdt|dai|btc|eth))?/i);
  return amountMatch ? amountMatch[1].replace(/[,.]/g, '') : null;
}

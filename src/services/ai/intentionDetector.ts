
import { ConversationMemory, getRecentlyMentionedCrypto, getRecentlyMentionedAmount, getRecentlyMentionedLockPeriod, hasCompleteActionInfo } from "./conversationMemory";
import { WalletSummary } from "./walletIntegration";

export interface UserIntention {
  action: string;
  targetCrypto: string | null;
  amount: string | null;
  sourceCrypto: string | null;
  lockPeriod: string | null;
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
    waitingForLockPeriod: memory.conversationFlow.isWaitingForLockPeriod,
    pendingAction: memory.pendingAction
  });
  
  const intention: UserIntention = {
    action: 'UNKNOWN',
    targetCrypto: null,
    amount: null,
    sourceCrypto: null,
    lockPeriod: null,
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
    const mentionedCrypto = extractCryptoFromMessage(message) || getRecentlyMentionedCrypto(memory);
    if (mentionedCrypto && memory.conversationFlow.actionInProgress) {
      intention.action = memory.conversationFlow.actionInProgress;
      intention.targetCrypto = mentionedCrypto;
      intention.confidence = 0.9;
      
      // Verificar se já temos amount e lockPeriod
      if (memory.pendingAction.amount) {
        intention.amount = memory.pendingAction.amount;
      }
      if (memory.pendingAction.lockPeriod) {
        intention.lockPeriod = memory.pendingAction.lockPeriod;
      }
      
      // Para STAKE, verificar se temos tudo
      if (intention.action === 'STAKE') {
        intention.needsMoreInfo = !(intention.targetCrypto && intention.amount && intention.lockPeriod);
        if (!intention.needsMoreInfo) {
          intention.context.conversationState = 'completing';
        }
      } else {
        intention.needsMoreInfo = !(intention.targetCrypto && intention.amount);
        if (!intention.needsMoreInfo) {
          intention.context.conversationState = 'completing';
        }
      }
      
      console.log("✅ Follow-up: crypto provided for action", intention.action);
      return intention;
    }
  }
  
  // CORRIGIDO: Melhorar detecção de follow-up para amount
  if (memory.conversationFlow.isWaitingForAmount) {
    intention.context.isFollowUp = true;
    intention.context.previouslyAskedFor = 'amount';
    intention.context.conversationState = 'continuing';
    
    console.log("🔍 Looking for amount in message:", message);
    const mentionedAmount = extractAmountFromMessage(message) || getRecentlyMentionedAmount(memory);
    console.log("💵 Extracted amount:", mentionedAmount);
    
    if (mentionedAmount && memory.pendingAction.type) {
      intention.action = memory.pendingAction.type;
      intention.targetCrypto = memory.pendingAction.targetCrypto;
      intention.amount = mentionedAmount;
      intention.confidence = 0.9;
      
      // Para STAKE, ainda precisa do lockPeriod
      if (intention.action === 'STAKE') {
        intention.lockPeriod = memory.pendingAction.lockPeriod;
        intention.needsMoreInfo = !intention.lockPeriod; // Só é completo se tem lockPeriod
        intention.context.conversationState = intention.needsMoreInfo ? 'continuing' : 'completing';
        console.log("🎯 STAKE follow-up: amount provided, needsMoreInfo:", intention.needsMoreInfo);
      } else {
        intention.needsMoreInfo = false;
        intention.context.conversationState = 'completing';
      }
      
      console.log("✅ Follow-up: amount provided for action", intention.action, "final intention:", intention);
      return intention;
    } else {
      console.log("❌ Could not extract amount from follow-up message");
    }
  }
  
  // NOVO: Se estamos esperando período de bloqueio - CORRIGIDO
  if (memory.conversationFlow.isWaitingForLockPeriod) {
    intention.context.isFollowUp = true;
    intention.context.previouslyAskedFor = 'lockPeriod';
    intention.context.conversationState = 'continuing';
    
    console.log("🔍 Extracting lock period from message:", message);
    const mentionedLockPeriod = extractLockPeriodFromMessage(message) || getRecentlyMentionedLockPeriod(memory);
    console.log("📅 Extracted lock period:", mentionedLockPeriod);
    
    if (mentionedLockPeriod && memory.pendingAction.type) {
      intention.action = memory.pendingAction.type;
      intention.targetCrypto = memory.pendingAction.targetCrypto;
      intention.amount = memory.pendingAction.amount;
      intention.lockPeriod = mentionedLockPeriod;
      intention.confidence = 0.9;
      intention.needsMoreInfo = false;
      intention.context.conversationState = 'completing';
      
      console.log("✅ Follow-up: lockPeriod provided for action", intention.action, "- Complete intention:", intention);
      return intention;
    }
  }
  
  // MELHORADO: Detectar ações explícitas na mensagem com extração completa
  if (/stak[ei]ng?|aplicar|render|juros|ganhar.*juros/i.test(message)) {
    intention.action = 'STAKE';
    intention.confidence = 0.8;
    intention.context.conversationState = 'new';
    
    console.log("🎯 STAKE action detected, extracting all parameters...");
    
    // Verificar se já temos crypto mencionada
    const cryptoMention = extractCryptoFromMessage(message) || getRecentlyMentionedCrypto(memory);
    if (cryptoMention) {
      intention.targetCrypto = cryptoMention;
      intention.confidence = 0.9;
      console.log("💰 Crypto extracted:", cryptoMention);
    }
    
    // Verificar se já temos amount
    const amountMention = extractAmountFromMessage(message) || getRecentlyMentionedAmount(memory);
    if (amountMention) {
      intention.amount = amountMention;
      console.log("💵 Amount extracted:", amountMention);
    }
    
    // Verificar se já temos lockPeriod
    const lockPeriodMention = extractLockPeriodFromMessage(message) || getRecentlyMentionedLockPeriod(memory);
    if (lockPeriodMention) {
      intention.lockPeriod = lockPeriodMention;
      console.log("📅 Lock period extracted:", lockPeriodMention);
    }
    
    // Verificar se temos info completa (para STAKE precisa dos 3)
    if (intention.targetCrypto && intention.amount && intention.lockPeriod) {
      intention.needsMoreInfo = false;
      intention.context.conversationState = 'completing';
      console.log("✅ STAKE action complete with all parameters!");
    } else {
      intention.needsMoreInfo = true;
      console.log("❓ STAKE action incomplete, missing:", {
        crypto: !intention.targetCrypto,
        amount: !intention.amount,
        lockPeriod: !intention.lockPeriod
      });
    }
    
    console.log("🎯 STAKE action final intention:", intention);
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
      }
      if (memory.pendingAction.lockPeriod) {
        intention.lockPeriod = memory.pendingAction.lockPeriod;
      }
      
      // Para STAKE, verificar se temos tudo
      if (intention.action === 'STAKE') {
        intention.needsMoreInfo = !(intention.targetCrypto && intention.amount && intention.lockPeriod);
      } else {
        intention.needsMoreInfo = !(intention.targetCrypto && intention.amount);
      }
      
      if (!intention.needsMoreInfo) {
        intention.context.conversationState = 'completing';
      }
      
      console.log("🔄 Continuing previous action with new crypto:", intention);
      return intention;
    }
  }
  
  // CORRIGIDO: Se temos apenas um valor como resposta, pode ser follow-up
  if (intention.action === 'UNKNOWN' && memory.conversationFlow.actionInProgress) {
    const amountOnly = extractAmountFromMessage(message);
    if (amountOnly) {
      intention.action = memory.conversationFlow.actionInProgress;
      intention.targetCrypto = memory.pendingAction.targetCrypto;
      intention.amount = amountOnly;
      intention.confidence = 0.9;
      intention.context.isFollowUp = true;
      intention.context.previouslyAskedFor = 'amount';
      intention.context.conversationState = 'continuing';
      
      // Para STAKE, ainda precisa do lockPeriod
      if (intention.action === 'STAKE') {
        intention.lockPeriod = memory.pendingAction.lockPeriod;
        intention.needsMoreInfo = !intention.lockPeriod;
        intention.context.conversationState = intention.needsMoreInfo ? 'continuing' : 'completing';
      } else {
        intention.needsMoreInfo = false;
        intention.context.conversationState = 'completing';
      }
      
      console.log("🔄 Amount-only follow-up detected:", intention);
      return intention;
    }
  }
  
  console.log("❓ Final intention (unknown):", intention);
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
 * CORRIGIDO: Extrai amount da mensagem com patterns mais robustos
 */
function extractAmountFromMessage(message: string): string | null {
  console.log("🔍 Trying to extract amount from:", message);
  
  // Patterns mais específicos para diferentes formatos
  const patterns = [
    /([0-9,.]+)\s*usdt/i,                           // "1000 USDT", "1.000 USDT"
    /([0-9,.]+)\s*dai/i,                            // "1000 DAI"
    /([0-9,.]+)\s*btc/i,                            // "0.1 BTC"
    /([0-9,.]+)\s*eth/i,                            // "1.5 ETH"
    /([0-9,.]+)\s*(?:reais?|r\$)/i,                 // "1000 reais", "R$ 1000"
    /(?:aplicar|investir|usar|colocar)\s+([0-9,.]+)/i, // "aplicar 1000"
    /^([0-9,.]+)$/                                  // Apenas números "1000"
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      const amount = match[1].replace(/[,.]/g, '');
      console.log("💵 Amount extracted using pattern:", pattern, "result:", amount);
      return amount;
    }
  }
  
  console.log("❌ No amount pattern matched");
  return null;
}

/**
 * CORRIGIDO: Extrai período de bloqueio da mensagem com patterns mais robustos
 */
function extractLockPeriodFromMessage(message: string): string | null {
  console.log("🔍 Trying to extract lock period from:", message);
  
  // Patterns mais específicos para diferentes formatos
  const patterns = [
    /(\d+)\s*dias?/i,                    // "30 dias", "30 dia"
    /(\d+)\s*day[s]?/i,                  // "30 days", "30 day"
    /(\d+)\s*meses?/i,                   // "3 meses", "1 mes"
    /(\d+)\s*month[s]?/i,                // "3 months", "1 month"
    /(\d+)\s*anos?/i,                    // "1 ano", "2 anos"
    /(\d+)\s*year[s]?/i,                 // "1 year", "2 years"
    /bloquear.*?(\d+)\s*dias?/i,         // "bloquear por 30 dias"
    /por\s+(\d+)\s*dias?/i,              // "por 30 dias"
    /durante\s+(\d+)\s*dias?/i           // "durante 30 dias"
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      const number = parseInt(match[1]);
      const unit = match[0].toLowerCase();
      
      console.log("📅 Lock period match found:", { number, unit, fullMatch: match[0] });
      
      // Converter para dias
      if (/meses?|month/i.test(unit)) {
        const days = (number * 30).toString();
        console.log("📅 Converted months to days:", days);
        return days;
      } else if (/anos?|year/i.test(unit)) {
        const days = (number * 365).toString();
        console.log("📅 Converted years to days:", days);
        return days;
      } else {
        console.log("📅 Using days directly:", number.toString());
        return number.toString();
      }
    }
  }
  
  console.log("❌ No lock period pattern matched");
  return null;
}

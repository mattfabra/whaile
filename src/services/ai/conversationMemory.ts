
import { ChatMessage } from "./types";

export interface ConversationMemory {
  recentContext: string[];
  pendingAction: {
    type: string | null;
    targetCrypto: string | null;
    amount: string | null;
    sourceCrypto: string | null;
  };
  userPreferences: {
    preferredStablecoin: string | null;
    riskTolerance: 'low' | 'medium' | 'high' | null;
  };
  conversationFlow: {
    isWaitingForCrypto: boolean;
    isWaitingForAmount: boolean;
    isWaitingForConfirmation: boolean;
    lastQuestion: string | null;
  };
  mentionedCryptos: string[];
  mentionedAmounts: string[];
}

/**
 * Analisa as últimas mensagens para extrair contexto e memória
 */
export function analyzeConversationMemory(messages: ChatMessage[]): ConversationMemory {
  const memory: ConversationMemory = {
    recentContext: [],
    pendingAction: {
      type: null,
      targetCrypto: null,
      amount: null,
      sourceCrypto: null
    },
    userPreferences: {
      preferredStablecoin: null,
      riskTolerance: null
    },
    conversationFlow: {
      isWaitingForCrypto: false,
      isWaitingForAmount: false,
      isWaitingForConfirmation: false,
      lastQuestion: null
    },
    mentionedCryptos: [],
    mentionedAmounts: []
  };
  
  // Analisar últimas 8 mensagens para contexto
  const recentMessages = messages.slice(-8);
  
  recentMessages.forEach((msg, index) => {
    memory.recentContext.push(`${msg.role}: ${msg.content}`);
    
    if (msg.role === 'assistant' && index === recentMessages.length - 1) {
      // Última resposta do assistente
      memory.conversationFlow.lastQuestion = msg.content;
      
      // Detectar se estava perguntando algo específico
      if (/qual.*crypto.*quer.*comprar|em qual.*crypto.*quer.*aplicar/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForCrypto = true;
        extractPendingActionFromAssistant(msg.content, memory.pendingAction);
      }
      
      if (/quanto.*quer.*investir|qual.*valor.*quer/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForAmount = true;
        extractTargetCryptoFromAssistant(msg.content, memory.pendingAction);
      }
      
      if (/bora.*fazer|confirma.*compra/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForConfirmation = true;
      }
    }
    
    if (msg.role === 'user') {
      // Extrair cryptos mencionadas
      const cryptoMatches = msg.content.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|usdt|usdc|dai)/gi);
      if (cryptoMatches) {
        memory.mentionedCryptos.push(...cryptoMatches.map(c => c.toUpperCase()));
      }
      
      // Extrair valores mencionados
      const amountMatches = msg.content.match(/([0-9,.]+)(?:\s*(?:reais?|r\$|usdt|dai|btc|eth))?/gi);
      if (amountMatches) {
        memory.mentionedAmounts.push(...amountMatches);
      }
      
      // Detectar tipo de ação
      if (/compr[ae]r?|invest[ae]r?|adquir[ae]r?/i.test(msg.content)) {
        memory.pendingAction.type = 'BUY';
      } else if (/vend[ae]r?/i.test(msg.content)) {
        memory.pendingAction.type = 'SELL';
      } else if (/troc[ae]r?|swap/i.test(msg.content)) {
        memory.pendingAction.type = 'SWAP';
      }
    }
  });
  
  // Detectar preferência por stablecoin
  const stablecoinUsage = memory.mentionedCryptos.filter(c => ['USDT', 'USDC', 'DAI'].includes(c));
  if (stablecoinUsage.length > 0) {
    memory.userPreferences.preferredStablecoin = stablecoinUsage[0];
  }
  
  return memory;
}

function extractPendingActionFromAssistant(content: string, pendingAction: any) {
  // Extrair informações de valor/crypto da pergunta do assistente
  const valueMatch = content.match(/([0-9,.]+)\s+(USDT|DAI|BTC|ETH)/i);
  if (valueMatch) {
    pendingAction.amount = valueMatch[1].replace(/[,.]/g, '');
    pendingAction.sourceCrypto = valueMatch[2].toUpperCase();
  }
  
  const fullBalanceMatch = content.match(/todo.*saldo.*de\s+(USDT|DAI|BTC|ETH)/i);
  if (fullBalanceMatch) {
    pendingAction.amount = 'all';
    pendingAction.sourceCrypto = fullBalanceMatch[1].toUpperCase();
  }
}

function extractTargetCryptoFromAssistant(content: string, pendingAction: any) {
  const cryptoMatch = content.match(/comprar\s+(BTC|ETH|SOL|ADA|DOT|AVAX|MATIC|LINK|XRP)/i);
  if (cryptoMatch) {
    pendingAction.targetCrypto = cryptoMatch[1].toUpperCase();
  }
}

/**
 * Verifica se o usuário mencionou crypto recentemente
 */
export function getRecentlyMentionedCrypto(memory: ConversationMemory): string | null {
  if (memory.mentionedCryptos.length > 0) {
    // Retorna a crypto mais recente que não seja stablecoin
    const nonStablecoins = memory.mentionedCryptos.filter(c => !['USDT', 'USDC', 'DAI'].includes(c));
    return nonStablecoins[nonStablecoins.length - 1] || null;
  }
  return null;
}

/**
 * Verifica se o usuário mencionou valor recentemente
 */
export function getRecentlyMentionedAmount(memory: ConversationMemory): string | null {
  if (memory.mentionedAmounts.length > 0) {
    return memory.mentionedAmounts[memory.mentionedAmounts.length - 1];
  }
  return null;
}

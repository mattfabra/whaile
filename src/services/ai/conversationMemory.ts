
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
    actionInProgress: string | null;
  };
  mentionedCryptos: string[];
  mentionedAmounts: string[];
  lastUserAction: string | null;
}

/**
 * MELHORADO: Analisa as últimas mensagens para extrair contexto e memória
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
      lastQuestion: null,
      actionInProgress: null
    },
    mentionedCryptos: [],
    mentionedAmounts: [],
    lastUserAction: null
  };
  
  // CRÍTICO: Analisar as últimas 6 mensagens para contexto mais robusto
  const recentMessages = messages.slice(-6);
  
  recentMessages.forEach((msg, index) => {
    memory.recentContext.push(`${msg.role}: ${msg.content}`);
    
    if (msg.role === 'user') {
      // MELHORADO: Detectar ações mais robustamente
      const userMessage = msg.content.toLowerCase();
      
      // Detectar tipos de ação
      if (/stak[ei]ng?|aplicar|render|juros/i.test(userMessage)) {
        memory.pendingAction.type = 'STAKE';
        memory.lastUserAction = 'STAKE';
        memory.conversationFlow.actionInProgress = 'STAKE';
      } else if (/compr[ae]r?|invest[ae]r?|adquir[ae]r?|pegar/i.test(userMessage)) {
        memory.pendingAction.type = 'BUY';
        memory.lastUserAction = 'BUY';
        memory.conversationFlow.actionInProgress = 'BUY';
      } else if (/vend[ae]r?/i.test(userMessage)) {
        memory.pendingAction.type = 'SELL';
        memory.lastUserAction = 'SELL';
        memory.conversationFlow.actionInProgress = 'SELL';
      } else if (/troc[ae]r?|swap/i.test(userMessage)) {
        memory.pendingAction.type = 'SWAP';
        memory.lastUserAction = 'SWAP';
        memory.conversationFlow.actionInProgress = 'SWAP';
      }
      
      // MELHORADO: Extrair cryptos mencionadas com mais precisão
      const cryptoPatterns = [
        /bitcoin|btc/gi,
        /ethereum|eth/gi,
        /solana|sol/gi,
        /avalanche|avax/gi,
        /cardano|ada/gi,
        /polygon|matic/gi,
        /polkadot|dot/gi,
        /chainlink|link/gi,
        /ripple|xrp/gi,
        /usdt|usdc|dai/gi
      ];
      
      cryptoPatterns.forEach(pattern => {
        const matches = userMessage.match(pattern);
        if (matches) {
          matches.forEach(match => {
            const normalizedCrypto = normalizeCryptoName(match);
            if (normalizedCrypto) {
              memory.mentionedCryptos.push(normalizedCrypto);
              // Se temos uma ação em progresso, associar a crypto
              if (memory.conversationFlow.actionInProgress) {
                memory.pendingAction.targetCrypto = normalizedCrypto;
              }
            }
          });
        }
      });
      
      // Extrair valores mencionados
      const amountMatches = userMessage.match(/([0-9,.]+)(?:\s*(?:reais?|r\$|usdt|dai|btc|eth))?/gi);
      if (amountMatches) {
        memory.mentionedAmounts.push(...amountMatches);
        if (memory.conversationFlow.actionInProgress && amountMatches.length > 0) {
          memory.pendingAction.amount = amountMatches[0].replace(/[,.]/g, '');
        }
      }
    }
    
    if (msg.role === 'assistant' && index === recentMessages.length - 1) {
      // Última resposta do assistente
      memory.conversationFlow.lastQuestion = msg.content;
      
      // CRÍTICO: Detectar se estava perguntando algo específico
      if (/qual.*crypto.*quer.*aplicar|qual.*moeda.*quer.*colocar|em qual.*crypto/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForCrypto = true;
      }
      
      if (/quanto.*quer.*investir|qual.*valor.*quer|quanto.*quer.*aplicar/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForAmount = true;
      }
      
      if (/bora.*fazer|confirma.*operação|pode confirmar/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForConfirmation = true;
      }
    }
  });
  
  // NOVO: Se temos crypto e ação, mas não temos amount, precisamos perguntar
  if (memory.pendingAction.type && memory.pendingAction.targetCrypto && !memory.pendingAction.amount) {
    memory.conversationFlow.isWaitingForAmount = true;
  }
  
  // Detectar preferência por stablecoin
  const stablecoinUsage = memory.mentionedCryptos.filter(c => ['USDT', 'USDC', 'DAI'].includes(c));
  if (stablecoinUsage.length > 0) {
    memory.userPreferences.preferredStablecoin = stablecoinUsage[0];
  }
  
  console.log("🧠 Conversation Memory:", {
    pendingAction: memory.pendingAction,
    actionInProgress: memory.conversationFlow.actionInProgress,
    waitingFor: {
      crypto: memory.conversationFlow.isWaitingForCrypto,
      amount: memory.conversationFlow.isWaitingForAmount,
      confirmation: memory.conversationFlow.isWaitingForConfirmation
    },
    mentionedCryptos: memory.mentionedCryptos,
    lastUserAction: memory.lastUserAction
  });
  
  return memory;
}

/**
 * NOVO: Normaliza nomes de crypto para símbolos padrão
 */
function normalizeCryptoName(crypto: string): string | null {
  const normalized = crypto.toLowerCase();
  
  const cryptoMap: Record<string, string> = {
    'bitcoin': 'BTC',
    'btc': 'BTC',
    'ethereum': 'ETH',
    'eth': 'ETH',
    'solana': 'SOL',
    'sol': 'SOL',
    'avalanche': 'AVAX',
    'avax': 'AVAX',
    'cardano': 'ADA',
    'ada': 'ADA',
    'polygon': 'MATIC',
    'matic': 'MATIC',
    'polkadot': 'DOT',
    'dot': 'DOT',
    'chainlink': 'LINK',
    'link': 'LINK',
    'ripple': 'XRP',
    'xrp': 'XRP',
    'usdt': 'USDT',
    'usdc': 'USDC',
    'dai': 'DAI'
  };
  
  return cryptoMap[normalized] || null;
}

/**
 * MELHORADO: Verifica se o usuário mencionou crypto recentemente
 */
export function getRecentlyMentionedCrypto(memory: ConversationMemory): string | null {
  if (memory.pendingAction.targetCrypto) {
    return memory.pendingAction.targetCrypto;
  }
  
  if (memory.mentionedCryptos.length > 0) {
    // Retorna a crypto mais recente que não seja stablecoin
    const nonStablecoins = memory.mentionedCryptos.filter(c => !['USDT', 'USDC', 'DAI'].includes(c));
    return nonStablecoins[nonStablecoins.length - 1] || null;
  }
  return null;
}

/**
 * MELHORADO: Verifica se o usuário mencionou valor recentemente
 */
export function getRecentlyMentionedAmount(memory: ConversationMemory): string | null {
  if (memory.pendingAction.amount) {
    return memory.pendingAction.amount;
  }
  
  if (memory.mentionedAmounts.length > 0) {
    return memory.mentionedAmounts[memory.mentionedAmounts.length - 1];
  }
  return null;
}

/**
 * NOVO: Verifica se temos informações suficientes para executar uma ação
 */
export function hasCompleteActionInfo(memory: ConversationMemory): boolean {
  const { pendingAction } = memory;
  
  if (!pendingAction.type) return false;
  
  switch (pendingAction.type) {
    case 'STAKE':
      return !!(pendingAction.targetCrypto && pendingAction.amount);
    case 'BUY':
    case 'SELL':
      return !!(pendingAction.targetCrypto && pendingAction.amount);
    case 'SWAP':
      return !!(pendingAction.targetCrypto && pendingAction.sourceCrypto && pendingAction.amount);
    default:
      return false;
  }
}

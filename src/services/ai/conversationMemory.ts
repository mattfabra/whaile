
import { ChatMessage } from "./types";

export interface ConversationMemory {
  recentContext: string[];
  pendingAction: {
    type: string | null;
    targetCrypto: string | null;
    amount: string | null;
    sourceCrypto: string | null;
    lockPeriod: string | null;
  };
  userPreferences: {
    preferredStablecoin: string | null;
    riskTolerance: 'low' | 'medium' | 'high' | null;
  };
  conversationFlow: {
    isWaitingForCrypto: boolean;
    isWaitingForAmount: boolean;
    isWaitingForLockPeriod: boolean;
    isWaitingForConfirmation: boolean;
    lastQuestion: string | null;
    actionInProgress: string | null;
  };
  mentionedCryptos: string[];
  mentionedAmounts: string[];
  mentionedLockPeriods: string[];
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
      sourceCrypto: null,
      lockPeriod: null
    },
    userPreferences: {
      preferredStablecoin: null,
      riskTolerance: null
    },
    conversationFlow: {
      isWaitingForCrypto: false,
      isWaitingForAmount: false,
      isWaitingForLockPeriod: false,
      isWaitingForConfirmation: false,
      lastQuestion: null,
      actionInProgress: null
    },
    mentionedCryptos: [],
    mentionedAmounts: [],
    mentionedLockPeriods: [],
    lastUserAction: null
  };
  
  // CRÍTICO: Analisar as últimas 6 mensagens para contexto mais robusto
  const recentMessages = messages.slice(-6);
  
  recentMessages.forEach((msg, index) => {
    memory.recentContext.push(`${msg.role}: ${msg.content}`);
    
    if (msg.role === 'user') {
      // MELHORADO: Detectar tipos de ação mais robustamente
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
      
      // CORRIGIDO: Extrair valores mencionados com patterns mais robustos e específicos
      const amountPatterns = [
        /([0-9,.]+)\s*usdt/gi,                           // "1000 USDT", "1.000 USDT"
        /([0-9,.]+)\s*dai/gi,                            // "1000 DAI"
        /([0-9,.]+)\s*(?:reais?|r\$)/gi,                 // "1000 reais", "R$ 1000"
        /(?:aplicar|investir|usar|colocar)\s+([0-9,.]+)/gi, // "aplicar 1000"
        /^([0-9,.]+)$/gi                                 // Apenas números "1000"
      ];
      
      amountPatterns.forEach(pattern => {
        const matches = userMessage.match(pattern);
        if (matches) {
          matches.forEach(match => {
            const amountMatch = match.match(/([0-9,.]+)/);
            if (amountMatch) {
              const amount = amountMatch[1].replace(/[,.]/g, '');
              memory.mentionedAmounts.push(amount);
              if (memory.conversationFlow.actionInProgress) {
                memory.pendingAction.amount = amount;
                console.log("💵 Amount saved to pending action:", amount);
              }
            }
          });
        }
      });
      
      // CORRIGIDO: Extrair período de bloqueio mencionado com patterns melhorados
      const lockPeriodPatterns = [
        /(\d+)\s*dias?/gi,
        /(\d+)\s*day[s]?/gi,
        /(\d+)\s*meses?/gi,
        /(\d+)\s*month[s]?/gi,
        /(\d+)\s*anos?/gi,
        /(\d+)\s*year[s]?/gi,
        /bloquear.*?(\d+)\s*dias?/gi,
        /por\s+(\d+)\s*dias?/gi
      ];
      
      lockPeriodPatterns.forEach(pattern => {
        const matches = userMessage.match(pattern);
        if (matches) {
          matches.forEach(match => {
            const normalizedPeriod = normalizeLockPeriod(match);
            if (normalizedPeriod) {
              memory.mentionedLockPeriods.push(normalizedPeriod);
              if (memory.conversationFlow.actionInProgress) {
                memory.pendingAction.lockPeriod = normalizedPeriod;
                console.log("📅 Lock period saved to pending action:", normalizedPeriod);
              }
            }
          });
        }
      });
    }
    
    if (msg.role === 'assistant' && index === recentMessages.length - 1) {
      // Última resposta do assistente
      memory.conversationFlow.lastQuestion = msg.content;
      
      // CRÍTICO: Detectar se estava perguntando algo específico
      if (/qual.*crypto.*quer.*aplicar|qual.*moeda.*quer.*colocar|em qual.*crypto/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForCrypto = true;
        console.log("🔍 Detected waiting for crypto from assistant question");
      }
      
      // CORRIGIDO: Detectar perguntas sobre valor com patterns mais específicos
      if (/quanto.*quer.*investir|qual.*valor.*quer|quanto.*quer.*aplicar|quanto.*você.*quer.*aplicar/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForAmount = true;
        console.log("🔍 Detected waiting for amount from assistant question");
      }
      
      // CORRIGIDO: Detectar se estava perguntando sobre período com patterns mais específicos
      if (/por quanto tempo|qual.*período|quantos dias|por quantos meses|tempo.*quer.*bloquear/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForLockPeriod = true;
        console.log("🔍 Detected waiting for lock period from assistant question");
      }
      
      if (/bora.*fazer|confirma.*operação|pode confirmar/i.test(msg.content)) {
        memory.conversationFlow.isWaitingForConfirmation = true;
      }
    }
  });
  
  // NOVO: Determinar o que está faltando para completar a ação
  if (memory.pendingAction.type === 'STAKE') {
    if (memory.pendingAction.targetCrypto && memory.pendingAction.amount && !memory.pendingAction.lockPeriod) {
      memory.conversationFlow.isWaitingForLockPeriod = true;
      console.log("🔍 Setting waiting for lock period - have crypto and amount");
    }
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
      lockPeriod: memory.conversationFlow.isWaitingForLockPeriod,
      confirmation: memory.conversationFlow.isWaitingForConfirmation
    },
    mentionedCryptos: memory.mentionedCryptos,
    mentionedAmounts: memory.mentionedAmounts,
    mentionedLockPeriods: memory.mentionedLockPeriods,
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
 * NOVO: Normaliza período de bloqueio para dias com mais robustez
 */
function normalizeLockPeriod(period: string): string {
  const normalized = period.toLowerCase();
  console.log("📅 Normalizing lock period:", normalized);
  
  // Extrair número usando patterns mais específicos
  const patterns = [
    /(\d+)\s*dias?/i,
    /(\d+)\s*day[s]?/i,
    /(\d+)\s*meses?/i,
    /(\d+)\s*month[s]?/i,
    /(\d+)\s*anos?/i,
    /(\d+)\s*year[s]?/i,
    /bloquear.*?(\d+)/i,
    /por\s+(\d+)/i,
    /(\d+)/i  // fallback para qualquer número
  ];
  
  for (const pattern of patterns) {
    const numberMatch = normalized.match(pattern);
    if (numberMatch) {
      const number = parseInt(numberMatch[1]);
      console.log("📅 Extracted number:", number, "from pattern:", pattern);
      
      // Converter para dias baseado na unidade
      if (/meses?|month/i.test(normalized)) {
        const result = (number * 30).toString();
        console.log("📅 Converted months to days:", result);
        return result;
      } else if (/anos?|year/i.test(normalized)) {
        const result = (number * 365).toString();
        console.log("📅 Converted years to days:", result);
        return result;
      } else {
        // Assumir dias
        console.log("📅 Using as days:", number.toString());
        return number.toString();
      }
    }
  }
  
  console.log("❌ Could not normalize lock period, using default");
  return "30"; // Default 30 dias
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
 * NOVO: Verifica se o usuário mencionou período recentemente
 */
export function getRecentlyMentionedLockPeriod(memory: ConversationMemory): string | null {
  if (memory.pendingAction.lockPeriod) {
    return memory.pendingAction.lockPeriod;
  }
  
  if (memory.mentionedLockPeriods.length > 0) {
    return memory.mentionedLockPeriods[memory.mentionedLockPeriods.length - 1];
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
      return !!(pendingAction.targetCrypto && pendingAction.amount && pendingAction.lockPeriod);
    case 'BUY':
    case 'SELL':
      return !!(pendingAction.targetCrypto && pendingAction.amount);
    case 'SWAP':
      return !!(pendingAction.targetCrypto && pendingAction.sourceCrypto && pendingAction.amount);
    default:
      return false;
  }
}

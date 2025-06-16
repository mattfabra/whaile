
import { ChatMessage } from "./types";

export function isEducationalQuestion(message: string): boolean {
  const questionPatterns = [
    /o que é|como funciona|que tipo|qual o risco|explique|me explique|qual a diferença|pra que serve|para que serve/i,
    /staking|stake|lending|empréstimo|seguro|comunidade|portfólio|carteira|token|moeda|crypto|cripto|blockchain|defi/i
  ];
  
  return questionPatterns[0].test(message) && questionPatterns[1].test(message);
}

export function isGreeting(message: string): boolean {
  return /^(olá|oi|eae|eai|hey|hello|bom dia|boa tarde|boa noite|opa)/i.test(message);
}

/**
 * MELHORADO: Detecta contexto de staking com mais precisão
 */
export function isStakingRelated(message: string, messages: ChatMessage[]): boolean {
  const currentMessage = message.toLowerCase().trim();
  
  console.log("🔍 Checking if staking related:", currentMessage);
  
  // 1. Mensagens explicitamente sobre staking
  if (/stak[ei]ng?|aplicar|render|juros|ganhar.*juros/i.test(currentMessage)) {
    console.log("✅ Direct staking message detected");
    return true;
  }
  
  // 2. MELHORADO: Verificar contexto de staking nas últimas 6 mensagens
  const recentMessages = messages.slice(-6);
  let hasStakingContext = false;
  let wasAskingForStakingInfo = false;
  
  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    
    // Se o assistente estava perguntando sobre staking
    if (msg.role === 'assistant') {
      const assistantContent = msg.content.toLowerCase();
      
      // MELHORADO: Padrões mais específicos para detectar perguntas sobre staking
      if (/stak[ei]ng|aplicar.*staking|quanto.*quer.*aplicar|qual.*crypto.*quer.*aplicar|por quanto tempo|quantos dias|período.*bloqu|tempo.*quer.*bloquear/i.test(assistantContent)) {
        hasStakingContext = true;
        wasAskingForStakingInfo = true;
        console.log("🔍 Found staking context in assistant:", assistantContent.substring(0, 80));
        break;
      }
    }
    
    // Se o usuário mencionou staking recentemente
    if (msg.role === 'user' && /stak[ei]ng|aplicar|render|juros/i.test(msg.content)) {
      hasStakingContext = true;
      console.log("🔍 Found staking context in user message:", msg.content.substring(0, 50));
      break;
    }
  }
  
  // 3. CRÍTICO: Se há contexto de staking, verificar se a mensagem atual é follow-up
  if (hasStakingContext && wasAskingForStakingInfo) {
    // MELHORADO: Padrões mais robustos para detectar respostas de staking
    const looksLikeCrypto = /bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp|usdt|usdc|dai/i.test(currentMessage);
    
    // CORRIGIDO: Padrões mais específicos para valores
    const looksLikeAmount = /^[0-9,.]+$|[0-9,.]+\s*(?:usdt|dai|reais?|r\$|btc|eth|sol)/i.test(currentMessage);
    
    // CORRIGIDO: Padrões mais específicos para período
    const looksLikePeriod = /^[0-9]+\s*(?:dias?|day[s]?|meses?|month[s]?|anos?|year[s]?)$|^[0-9]+$/i.test(currentMessage);
    
    // NOVO: Detectar confirmações simples
    const looksLikeConfirmation = /^(?:sim|yes|ok|confirmo|bora|vamos|fazer)$/i.test(currentMessage);
    
    if (looksLikeCrypto || looksLikeAmount || looksLikePeriod || looksLikeConfirmation) {
      console.log("✅ Detected staking follow-up:", {
        crypto: looksLikeCrypto,
        amount: looksLikeAmount,
        period: looksLikePeriod,
        confirmation: looksLikeConfirmation,
        message: currentMessage
      });
      return true;
    }
  }
  
  console.log("❌ Not staking related");
  return false;
}

export function getTokenSymbol(token: string): string {
  const symbols: Record<string, string> = {
    'btc': 'BTC', 'bitcoin': 'BTC',
    'eth': 'ETH', 'ethereum': 'ETH',
    'sol': 'SOL', 'solana': 'SOL',
    'avax': 'AVAX', 'avalanche': 'AVAX',
    'ada': 'ADA', 'cardano': 'ADA',
    'matic': 'MATIC', 'polygon': 'MATIC',
    'usdt': 'USDT', 'dai': 'DAI',
    'dot': 'DOT', 'polkadot': 'DOT',
    'link': 'LINK', 'chainlink': 'LINK',
    'xrp': 'XRP', 'ripple': 'XRP',
    'usdc': 'USDC'
  };
  
  return symbols[token.toLowerCase()] || token.toUpperCase();
}

export function getPeriodFromText(period: string): string {
  const periods: Record<string, string> = {
    'diário': 'daily', 'diario': 'daily', 'daily': 'daily',
    'semanal': 'weekly', 'weekly': 'weekly',
    'mensal': 'monthly', 'monthly': 'monthly'
  };
  
  return periods[period.toLowerCase()] || 'current';
}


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
 * NOVO: Detecta se a mensagem está relacionada a staking ou é follow-up de staking
 */
export function isStakingRelated(message: string, messages: ChatMessage[]): boolean {
  const currentMessage = message.toLowerCase().trim();
  
  // 1. Mensagens explicitamente sobre staking
  if (/stak[ei]ng?|aplicar|render|juros|ganhar.*juros/i.test(currentMessage)) {
    console.log("🎯 Direct staking message detected");
    return true;
  }
  
  // 2. Verificar se é follow-up de staking nas últimas mensagens
  const recentMessages = messages.slice(-4);
  let isStakingContext = false;
  let wasAskingForInfo = false;
  
  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    
    // Se o assistente estava perguntando algo relacionado a staking
    if (msg.role === 'assistant') {
      if (/stak[ei]ng|aplicar.*staking|quanto.*quer.*aplicar|qual.*crypto.*quer.*aplicar|por quanto tempo|quantos dias|período.*bloqu/i.test(msg.content)) {
        isStakingContext = true;
        wasAskingForInfo = true;
        console.log("🔍 Found staking context in assistant message:", msg.content.substring(0, 50));
        break;
      }
    }
    
    // Se o usuário mencionou staking nas últimas mensagens
    if (msg.role === 'user' && /stak[ei]ng|aplicar|render|juros/i.test(msg.content)) {
      isStakingContext = true;
      console.log("🔍 Found staking context in user message:", msg.content.substring(0, 50));
      break;
    }
  }
  
  // 3. Se é contexto de staking e a mensagem atual pode ser follow-up
  if (isStakingContext && wasAskingForInfo) {
    // Verificar se parece resposta para pergunta sobre staking
    const looksLikeCrypto = /bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp/i.test(currentMessage);
    const looksLikeAmount = /[0-9,.]+\s*(usdt|dai|reais?|r\$)|^[0-9,.]+$/i.test(currentMessage);
    const looksLikePeriod = /[0-9]+\s*(dias?|day[s]?|meses?|month[s]?|anos?|year[s]?)/i.test(currentMessage);
    
    if (looksLikeCrypto || looksLikeAmount || looksLikePeriod) {
      console.log("✅ Detected staking follow-up:", {
        crypto: looksLikeCrypto,
        amount: looksLikeAmount,
        period: looksLikePeriod,
        message: currentMessage
      });
      return true;
    }
  }
  
  console.log("❌ Not staking related:", currentMessage);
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

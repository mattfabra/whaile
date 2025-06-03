
import { ChatMessage } from "./types";
import { getTokenSymbol } from "./utils";
import { ConversationContext } from "./conversationContext";

// Função para detectar resposta de continuidade
export function detectContinuationResponse(message: string, context: ConversationContext): string | null {
  const cleanMessage = message.trim().toLowerCase();
  
  // Se estava esperando nome de crypto e usuário respondeu com um nome
  if (context.waitingForCrypto) {
    const cryptoMatch = cleanMessage.match(/^(?:btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)$/i) ||
                        cleanMessage.match(/(?:quero|comprar|investir.*em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    
    if (cryptoMatch) {
      const targetCrypto = getTokenSymbol(cryptoMatch[1] || cryptoMatch[0]);
      
      if (context.sourceInfo) {
        const { amount, crypto } = context.sourceInfo;
        
        if (amount === "all") {
          return `Massa! Vou usar todo seu saldo de ${crypto} pra comprar ${targetCrypto}. Bora fazer essa compra? 🚀\n\n[ACTION:BUY] symbol=${targetCrypto} usingCrypto=${crypto} useFullBalance=true`;
        } else {
          return `Show! Vou usar ${amount} ${crypto} pra comprar ${targetCrypto}. Confirma essa compra? 🚀\n\n[ACTION:BUY] symbol=${targetCrypto} usingCrypto=${crypto} usingAmount=${amount}`;
        }
      }
    }
  }
  
  // Se estava esperando quantidade e usuário respondeu com valor + crypto
  if (context.waitingForAmount && context.targetCrypto) {
    // Detectar padrões como "10.000 USDT", "usar 5000 DAI", etc.
    const amountCryptoMatch = cleanMessage.match(/(?:usar\s+)?([0-9,.]+)\s+(usdt|dai|btc|bitcoin|eth|ethereum|sol|solana|usdc)/i);
    if (amountCryptoMatch) {
      const amount = amountCryptoMatch[1].replace(/[,.]/g, '');
      const sourceCrypto = getTokenSymbol(amountCryptoMatch[2]);
      return `Perfeito! Vou usar ${amount} ${sourceCrypto} pra comprar ${context.targetCrypto}. Bora fazer? 🚀\n\n[ACTION:BUY] symbol=${context.targetCrypto} usingCrypto=${sourceCrypto} usingAmount=${amount}`;
    }
    
    // Detectar apenas valor em reais
    const amountMatch = cleanMessage.match(/(?:r\$\s*)?([0-9,.]+)(?:\s*reais?)?/);
    if (amountMatch) {
      const amount = amountMatch[1].replace(/[,.]/g, '');
      return `Perfeito! Vou comprar ${context.targetCrypto} usando R$ ${amount}. Bora fazer? 🚀\n\n[ACTION:BUY] symbol=${context.targetCrypto} usingAmount=${amount}`;
    }
  }
  
  return null;
}

// Função para detectar apenas nome de crypto como resposta
export function detectSimpleCryptoResponse(message: string, messages: ChatMessage[]): string | null {
  const cleanMessage = message.trim().toLowerCase();
  
  // Verificar se é apenas um nome de crypto
  const cryptoOnlyMatch = cleanMessage.match(/^(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)$/i);
  
  if (cryptoOnlyMatch) {
    const targetCrypto = getTokenSymbol(cryptoOnlyMatch[1]);
    
    // Verificar se há contexto anterior de quantidade/valor
    const lastAssistantMsg = messages[messages.length - 2];
    if (lastAssistantMsg && lastAssistantMsg.role === 'assistant') {
      // Se perguntou "qual crypto comprar" e tem valor mencionado anteriormente
      if (/qual.*crypto.*comprar|qual.*moeda.*quer/i.test(lastAssistantMsg.content)) {
        const valueMatch = lastAssistantMsg.content.match(/([0-9,.]+)\s+([A-Z]+)/);
        if (valueMatch) {
          const amount = valueMatch[1].replace(/[,.]/g, '');
          const sourceCrypto = valueMatch[2];
          return `Ótima escolha! Vou usar ${amount} ${sourceCrypto} pra comprar ${targetCrypto}. Confirma? 🚀\n\n[ACTION:BUY] symbol=${targetCrypto} usingCrypto=${sourceCrypto} usingAmount=${amount}`;
        }
      }
    }
    
    // Se não tem contexto, perguntar sobre valor
    return `Excelente! ${targetCrypto} é uma ótima escolha. Quanto você quer investir?`;
  }
  
  return null;
}

// Função para detectar confirmação do usuário
export function detectUserConfirmation(lastUserMessage: string, lastAssistantMessage: string): string | null {
  const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
  const isConfirmationResponse = /Bora fazer/.test(lastAssistantMessage);
  const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale)\b/i.test(lastUserMessage);
  
  // Se o usuário confirmou e tinha ação pendente, executar
  if (isConfirmationResponse && isUserConfirming && actionMatch) {
    console.log("Usuário confirmou ação, retornando tag:", actionMatch[0]);
    return `Opa, bora lá então! Fazendo isso pra você agora... 🚀\n\n${actionMatch[0]}`;
  }
  
  return null;
}

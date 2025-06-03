
import { ChatMessage } from "./types";
import { getTokenSymbol } from "./utils";

export interface ConversationContext {
  waitingForCrypto: boolean;
  waitingForAmount: boolean;
  previousAction: string | null;
  sourceInfo: {
    amount: string;
    crypto: string;
  } | null;
  targetCrypto: string | null;
  lastAssistantQuestion: string | null;
}

// Função para extrair contexto das mensagens anteriores
export function extractConversationContext(messages: ChatMessage[]): ConversationContext {
  const context: ConversationContext = {
    waitingForCrypto: false,
    waitingForAmount: false,
    previousAction: null,
    sourceInfo: null,
    targetCrypto: null,
    lastAssistantQuestion: null
  };

  // Analisar as últimas 4 mensagens para entender o contexto
  const recentMessages = messages.slice(-4);
  
  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    
    if (msg.role === 'assistant') {
      context.lastAssistantQuestion = msg.content;
      
      // Detectar se estava perguntando sobre crypto de destino
      if (/Em qual crypto você quer aplicar|Qual crypto você quer comprar|qual crypto.*quer.*investir|Qual moeda você quer pegar/i.test(msg.content)) {
        context.waitingForCrypto = true;
        
        // Extrair informações de origem da pergunta do assistente
        const sourceMatch = msg.content.match(/(?:investir|usar)\s+([0-9,.]+)\s+([A-Z]+)|todo.*saldo.*de\s+([A-Z]+)/i);
        if (sourceMatch) {
          context.sourceInfo = {
            amount: sourceMatch[1] ? sourceMatch[1].replace(/[,.]/g, '') : "all",
            crypto: sourceMatch[2] || sourceMatch[3]
          };
        }
      }
      
      // Detectar se estava perguntando sobre quantidade
      if (/quanto.*quer.*investir|qual valor.*quer.*investir|me fala.*quanto/i.test(msg.content)) {
        context.waitingForAmount = true;
        
        // Extrair crypto de destino da pergunta
        const cryptoMatch = msg.content.match(/comprar\s+([A-Z]+)|quer\s+([A-Z]+)/i);
        if (cryptoMatch) {
          context.targetCrypto = cryptoMatch[1] || cryptoMatch[2];
        }
      }
      break;
    }
  }

  return context;
}

// Função para extrair informações de crypto das mensagens anteriores
export function extractPreviousCryptoMention(messages: ChatMessage[]): string | null {
  const recentMessages = messages.slice(-3); // Últimas 3 mensagens
  
  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    if (msg.role === 'user') {
      const cryptoMatch = msg.content.match(/(bitcoin|btc|ethereum|eth|solana|sol|avalanche|avax|cardano|ada|polygon|matic|polkadot|dot|chainlink|link|ripple|xrp)/i);
      if (cryptoMatch) {
        return getTokenSymbol(cryptoMatch[1]);
      }
    }
  }
  
  return null;
}

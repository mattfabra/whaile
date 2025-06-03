
import { ChatMessage } from "./types";
import { extractPreviousCryptoMention } from "./conversationContext";

// Gerar respostas contextuais para comandos incompletos
export function generateContextualResponse(message: string, messages: ChatMessage[]): string | null {
  // Respostas mais naturais para comandos incompletos com contexto
  if (/compr[ae][r]?|invest[ae][r]?|adquir[ae][r]?/i.test(message)) {
    // Verificar se há crypto mencionado anteriormente
    const previousCrypto = extractPreviousCryptoMention(messages);
    if (previousCrypto) {
      return `Show! Você quer comprar ${previousCrypto}. Quanto você quer investir?`;
    }
    
    const variations = [
      "Show! O que você quer comprar hoje?",
      "Massa! Qual crypto tá no seu radar?", 
      "Opa! Me conta qual você quer pegar e quanto vai investir?",
      "Tranquilo! Qual moeda você tá de olho?"
    ];
    return variations[Math.floor(Math.random() * variations.length)];
  }
  
  if (/vend[ae][r]?/i.test(message)) {
    return "Beleza! Qual crypto você quer vender e quanto?";
  }
  
  if (/troc[ae][r]?/i.test(message)) {
    return "Show! Quais moedas você quer trocar?";
  }
  
  return null;
}

// Gerar resposta padrão para comandos não reconhecidos
export function generateFallbackResponse(): string {
  const contextualResponses = [
    "Opa! Me explica melhor o que você quer fazer. Comprar, vender, fazer staking...?",
    "Eae! Não captei direito. Você quer fazer algum trade ou outra operação?",
    "Show! Pode detalhar? Assim consigo te ajudar certinho.",
    "Beleza! Qual operação você tem em mente? Trade, staking, seguros...?"
  ];
  
  return contextualResponses[Math.floor(Math.random() * contextualResponses.length)];
}

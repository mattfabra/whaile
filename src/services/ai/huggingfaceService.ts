
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Sending to Hugging Face API with model:", HF_MODEL_ID);
    
    // Check if the array already contains a system message
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    // Only add the system message if it doesn't already exist
    const formattedMessages = hasSystemMessage
      ? messages
      : [{ role: "system", content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Para desenvolvimento, retornamos uma resposta simples
    // Em produção, isso se conectaria à API do Hugging Face
    
    // Simulamos uma resposta baseada no último input do usuário
    // Find the last user message by iterating from the end
    let lastUserMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessage = messages[i].content;
        break;
      }
    }
    
    // Verifica se é uma saudação
    if (/^(olá|oi|bom dia|boa tarde|boa noite|hey|hello)/i.test(lastUserMessage)) {
      return "Olá! Sou o Alfred, seu assistente na plataforma. Como posso ajudar hoje?";
    }
    
    // Verifica se parece ser um comando para comprar/vender/trocar cripto
    if (/compr[ae]|vend[ae]|troc[ae]|envi[ae]|transfer/i.test(lastUserMessage)) {
      // Verifica se o comando está incompleto
      if (!(/quanto|valor|[0-9]/.test(lastUserMessage))) {
        return "Por favor, especifique a quantidade que deseja operar. Quanto você gostaria de processar?";
      } else {
        // Simula um comando completo com ação que requer confirmação
        if (/compr[ae]|adquir[ae]/i.test(lastUserMessage) && /btc|bitcoin/i.test(lastUserMessage)) {
          return "Você quer comprar Bitcoin. Confirma esta ação?\n\n[ACTION:BUY] symbol=BTC amount=0.1 usingSymbol=USDT usingAmount=1000";
        } else if (/vend[ae]/i.test(lastUserMessage) && /eth|ethereum/i.test(lastUserMessage)) {
          return "Você quer vender Ethereum. Confirma esta ação?\n\n[ACTION:SELL] symbol=ETH amount=0.5";
        } else if (/troc[ae]/i.test(lastUserMessage)) {
          return "Você quer trocar criptomoedas. Confirma esta ação?\n\n[ACTION:SWAP] fromSymbol=BTC fromAmount=0.1 toSymbol=ETH";
        }
      }
    }
    
    // Resposta padrão
    return "Estou aqui para ajudar com suas operações de cripto. Como posso ajudar hoje?";
    
  } catch (error) {
    console.error("Error in Hugging Face service:", error);
    throw error;
  }
}

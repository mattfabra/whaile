
import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";
import { processWithAlfredBrain } from "./alfredBrain";
import { isEducationalQuestion } from "./utils";
import { handleEducationalQuestion } from "./messageProcessors";

export async function sendMessageToHuggingFace(
  messages: ChatMessage[], 
  wallet?: WalletContextType
): Promise<string> {
  try {
    console.log("🚀 Alfred Brain Service: Processando mensagem");
    
    const lastUserMessage = messages
      .filter(msg => msg.role === 'user')
      .pop()?.content || "";
    
    // Verificar perguntas educacionais primeiro (não precisam de contexto da carteira)
    if (isEducationalQuestion(lastUserMessage)) {
      return handleEducationalQuestion(lastUserMessage);
    }
    
    // Se não tem carteira, usar fallback básico
    if (!wallet) {
      console.warn("⚠️ Carteira não fornecida, usando resposta básica");
      return "Opa! Preciso acessar sua carteira para te ajudar melhor. Que tal recarregar a página?";
    }
    
    // Processar com o Alfred Brain completo
    const brainContext = {
      messages,
      wallet,
      lastUserMessage
    };
    
    const response = await processWithAlfredBrain(brainContext);
    
    if (response.hasAction && response.actionTag) {
      return `${response.message}\n\n${response.actionTag}`;
    }
    
    return response.message;
    
  } catch (error) {
    console.error("💥 Erro no Alfred Brain Service:", error);
    return "Ops! Tive um problema ao processar sua mensagem. Pode tentar novamente? 🤖";
  }
}

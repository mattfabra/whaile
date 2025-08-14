
import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";
import { sendMessageToOpenAI } from "./openaiService";
import { processWithAlfredBrain } from "./alfredBrain";
import { isEducationalQuestion, isStakingRelated } from "./utils";
import { handleEducationalQuestion } from "./messageProcessors";

export async function sendMessageToHuggingFace(
  messages: ChatMessage[], 
  wallet?: WalletContextType
): Promise<string> {
  try {
    console.log("🚀 Alfred AI Service: Processando mensagem");
    
    const lastUserMessage = messages
      .filter(msg => msg.role === 'user')
      .pop()?.content || "";
    
    // NOVO: Verificar se é contexto de staking primeiro
    if (isStakingRelated(lastUserMessage, messages)) {
      console.log("🎯 Staking context detected, using Alfred Brain");
      
      if (!wallet) {
        console.warn("⚠️ Carteira não fornecida para staking, solicitando");
        return "Opa! Preciso acessar sua carteira para te ajudar com staking. Que tal recarregar a página?";
      }
      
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
    }
    
    // Verificar perguntas educacionais primeiro (podem usar Hugging Face para respostas mais ricas)
    if (isEducationalQuestion(lastUserMessage)) {
      try {
        // Tentar usar Hugging Face GPT-OSS 20B para perguntas educacionais
        return await sendMessageToOpenAI(messages, wallet);
      } catch (error) {
        // Fallback para sistema local
        return handleEducationalQuestion(lastUserMessage);
      }
    }
    
    // Se não tem carteira, usar resposta básica
    if (!wallet) {
      console.warn("⚠️ Carteira não fornecida, usando resposta básica");
      return "Opa! Preciso acessar sua carteira para te ajudar melhor. Que tal recarregar a página?";
    }
    
    // Usar o serviço principal Hugging Face GPT-OSS 20B
    try {
      console.log("🤖 Usando Hugging Face GPT-OSS 20B...");
      const hfResponse = await sendMessageToOpenAI(messages, wallet);
      console.log("✅ Hugging Face GPT-OSS 20B funcionou!");
      return hfResponse;
    } catch (error) {
      console.warn("⚠️ Hugging Face falhou, usando Alfred Brain local:", error);
      
      // Fallback para o Alfred Brain local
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
    }
    
  } catch (error) {
    console.error("💥 Erro no Alfred AI Service:", error);
    return "Ops! Tive um problema ao processar sua mensagem. Pode tentar novamente? 🤖";
  }
}

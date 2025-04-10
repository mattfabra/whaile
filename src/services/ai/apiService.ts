
import { toast } from "@/hooks/use-toast";
import { ChatMessage, ChatRole } from "./types";
import { sendMessageToHuggingFace } from "./huggingfaceService";
import { SYSTEM_PROMPT } from "./config";

export async function sendMessageToAI(messages: ChatMessage[]): Promise<string> {
  try {
    // Certifique-se de que temos um system prompt no início
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    const messagesWithSystem = hasSystemMessage 
      ? messages 
      : [{ role: 'system' as ChatRole, content: SYSTEM_PROMPT }, ...messages];
    
    // Use apenas o Hugging Face para processamento de IA
    return await sendMessageToHuggingFace(messagesWithSystem);
  } catch (error) {
    console.error('Error sending message to AI service:', error);
    toast({
      title: "Erro do Assistente",
      description: "Não foi possível conectar ao serviço de IA. Por favor, tente novamente.",
      variant: "destructive"
    });
    throw error;
  }
}

// Exporta o serviço do Hugging Face diretamente
export const sendMessageToOpenAI = sendMessageToHuggingFace;

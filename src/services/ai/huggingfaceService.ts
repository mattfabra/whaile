
import { sendMessageToGPTOSS } from "./gptOssService";
import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";

/**
 * Serviço principal para envio de mensagens - agora usa GPT-OSS 20B
 */
export async function sendMessageToHuggingFace(messages: ChatMessage[], wallet?: WalletContextType): Promise<string> {
  console.log('🤖 sendMessageToHuggingFace called with', messages.length, 'messages');
  
  try {
    // Sempre usar o modelo GPT-OSS 20B via Hugging Face
    console.log('🎯 Enviando para GPT-OSS 20B via Hugging Face');
    return await sendMessageToGPTOSS(messages);

  } catch (error) {
    console.error('❌ Erro no sendMessageToHuggingFace:', error);
    return "Desculpe, estou enfrentando algumas dificuldades técnicas no momento. Pode tentar novamente em alguns instantes?";
  }
}

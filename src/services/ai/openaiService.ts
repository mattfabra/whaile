// OpenAI service functions - Redirecionado para GPT-OSS 20B
import { sendMessageToGPTOSS } from "./gptOssService";
import { ChatMessage } from "./types";

/**
 * Função mantida para compatibilidade - agora redireciona para GPT-OSS 20B
 */
export async function sendMessageToOpenAI(messages: ChatMessage[]): Promise<string> {
  console.log('🔗 sendMessageToOpenAI redirecionando para GPT-OSS 20B');
  return await sendMessageToGPTOSS(messages);
};

/**
 * Teste de conexão com o serviço GPT-OSS 20B
 */
export async function testOpenAIConnection(): Promise<boolean> {
  try {
    const testMessages: ChatMessage[] = [
      { role: 'user', content: 'Hello' }
    ];
    
    await sendMessageToGPTOSS(testMessages);
    return true;
  } catch (error) {
    console.error('❌ Teste de conexão falhou:', error);
    return false;
  }
}
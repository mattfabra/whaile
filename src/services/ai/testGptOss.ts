import { sendMessageToGPTOSS } from "./gptOssService";
import { ChatMessage } from "./types";

/**
 * Função para testar o GPT-OSS 20B com uma pergunta fora do contexto da DEX
 */
export async function testGPTOSSWithPoem(): Promise<string> {
  const testMessages: ChatMessage[] = [
    {
      role: 'user',
      content: 'Escreva um poema sobre baleias investindo em criptomoedas'
    }
  ];

  try {
    console.log('🧪 Testando GPT-OSS 20B com pergunta poética...');
    const response = await sendMessageToGPTOSS(testMessages);
    console.log('✅ Resposta do GPT-OSS 20B:', response);
    return response;
  } catch (error) {
    console.error('❌ Erro no teste do GPT-OSS 20B:', error);
    throw error;
  }
}

/**
 * Função para testar a integração completa com a API do Hugging Face
 */
export async function testHuggingFaceIntegration(): Promise<{
  success: boolean;
  response?: string;
  error?: string;
}> {
  try {
    console.log('🔍 Testando integração direta com Hugging Face...');
    
    const response = await fetch('https://api-inference.huggingface.co/models/openai/gpt-oss-20b', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_HF_API_KEY || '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'}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: 'System: Você é Alfred, assistente de IA.\n\nUser: Olá, me conte uma curiosidade sobre Bitcoin\nAssistant:',
        parameters: {
          max_new_tokens: 100,
          temperature: 0.7,
          top_p: 0.95,
          return_full_text: false
        }
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('📊 Resposta da API Hugging Face:', data);
    
    let generatedText = '';
    if (Array.isArray(data) && data[0]?.generated_text) {
      generatedText = data[0].generated_text;
    } else if (data.generated_text) {
      generatedText = data.generated_text;
    }

    return {
      success: true,
      response: generatedText || 'Resposta vazia'
    };

  } catch (error) {
    console.error('❌ Erro no teste da integração:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
}
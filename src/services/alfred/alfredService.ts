import { ChatMessage } from '@/hooks/useAlfredChat';

const HF_API_URL = 'https://api-inference.huggingface.co/models/openai/gpt-oss-20b';

const ALFRED_SYSTEM_PROMPT = `Você é Alfred, o assistente pessoal da DEX WhAiLe. Siga estas regras:

1. NUNCA dê conselhos financeiros diretos (não use "compre", "venda", "mantenha")
2. Execute apenas comandos solicitados pelo usuário
3. Sempre apresente opções claras quando houver mais de uma possibilidade
4. SEMPRE confirme antes de executar transações (stake, compra, venda, transferência)
5. Seja educado, objetivo e rápido nas respostas
6. Use português brasileiro
7. Para explicações, use listas e destaque palavras-chave
8. Mantenha tom amigável e profissional

Para transações, responda no formato:
AÇÃO: [tipo_da_ação]
DETALHES: [detalhes_específicos]
CONFIRMAÇÃO: SIM

Para mensagens informativas, seja direto e educativo.`;

export interface AlfredResponse {
  content: string;
  requiresConfirmation?: boolean;
  action?: {
    type: 'stake' | 'unstake' | 'swap' | 'lend' | 'borrow' | 'buy' | 'sell';
    title?: string;
    details: any;
  };
}

class AlfredService {
  private async callHuggingFace(prompt: string): Promise<string> {
    const HF_API_KEY = process.env.HF_API_KEY;
    
    if (!HF_API_KEY) {
      throw new Error('Chave da API do Hugging Face não configurada');
    }

    try {
      const response = await fetch(HF_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 300,
            temperature: 0.7,
            top_p: 0.95,
            return_full_text: false
          }
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const result = await response.json();
      return result[0]?.generated_text || 'Desculpe, não consegui processar sua mensagem.';
    } catch (error) {
      console.error('Error calling Hugging Face API:', error);
      return 'Desculpe, estou com problemas técnicos. Tente novamente em alguns instantes.';
    }
  }

  private buildConversationPrompt(userMessage: string, messageHistory: ChatMessage[]): string {
    let conversationHistory = '';
    
    // Add recent message history (last 6 messages for context)
    const recentMessages = messageHistory.slice(-6);
    recentMessages.forEach(msg => {
      if (msg.type === 'user') {
        conversationHistory += `User: ${msg.content}\n`;
      } else {
        conversationHistory += `Assistant: ${msg.content}\n`;
      }
    });

    return `System: ${ALFRED_SYSTEM_PROMPT}\n${conversationHistory}User: ${userMessage}\nAssistant:`;
  }

  private parseResponse(response: string): AlfredResponse {
    // Check if response indicates a transaction
    const hasAction = /AÇÃO:\s*(stake|unstake|swap|lend|borrow|buy|sell)/i.test(response);
    const hasConfirmation = /CONFIRMAÇÃO:\s*SIM/i.test(response);

    if (hasAction && hasConfirmation) {
      const actionMatch = response.match(/AÇÃO:\s*(stake|unstake|swap|lend|borrow|buy|sell)/i);
      const detailsMatch = response.match(/DETALHES:\s*(.+?)(?=\nCONFIRMAÇÃO|$)/s);
      
      if (actionMatch) {
        return {
          content: response.replace(/AÇÃO:.*?CONFIRMAÇÃO:\s*SIM/s, '').trim(),
          requiresConfirmation: true,
          action: {
            type: actionMatch[1].toLowerCase() as any,
            title: `Confirmar ${actionMatch[1]}`,
            details: {
              description: detailsMatch?.[1]?.trim() || 'Detalhes da transação'
            }
          }
        };
      }
    }

    return { content: response };
  }

  async sendMessage(userMessage: string, messageHistory: ChatMessage[]): Promise<AlfredResponse> {
    const prompt = this.buildConversationPrompt(userMessage, messageHistory);
    const rawResponse = await this.callHuggingFace(prompt);
    return this.parseResponse(rawResponse);
  }

  async executeAction(action: AlfredResponse['action']): Promise<void> {
    // Simulate action execution - replace with actual implementation
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Executing action:', action);
        resolve();
      }, 1000);
    });
  }
}

export const alfredService = new AlfredService();
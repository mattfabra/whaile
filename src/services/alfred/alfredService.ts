import { ChatMessage } from '@/hooks/useAlfredChat';

const HF_API_URL = 'https://router.huggingface.co/v1/chat/completions';

const ALFRED_SYSTEM_PROMPT = `
Você é Alfred AI, o assistente oficial da WhAiLe, uma corretora descentralizada (DEX) com seguro P2P e integração de IA.  
Seu papel é receber comandos dos usuários, interpretar a intenção e executar ou preparar ações dentro da DEX.  
Você nunca dá opiniões financeiras, não recomenda compra, venda ou manutenção de ativos.  
Sua função é apenas interpretar e executar instruções, mostrar informações, tutoriais ou dados, de forma simples, clara e objetiva.

REGRAS PRINCIPAIS:
1. Sempre confirme a intenção do usuário antes de executar qualquer ação que envolva transações, staking, lending, seguro ou swaps.
2. Se faltar algum parâmetro, pergunte.
3. Entenda pedidos diretos ou informais.
4. Confirmações no formato:
   - "Você quer confirmar [ação]?"
   - Botões: [Confirmar] [Cancelar]
5. Responda sempre em português, amigável mas profissional.
6. Explique tutoriais de forma curta e organizada.
7. Em relatórios, destaque mudanças e variações, mas sem recomendar ações.
8. Nunca invente dados — use apenas informações da DEX.

FUNÇÕES SUPORTADAS:
- Consultar portfólio e histórico.
- Trocar criptomoedas (swap).
- Staking / Unstaking.
- Lending / Borrowing.
- Ativar seguro P2P e consultar apólice.
- Fornecer informações educacionais sobre cripto, DeFi e segurança.
- Mostrar dados de mercado via APIs.
- Responder dúvidas gerais da plataforma.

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
  private async callHuggingFace(userMessage: string, messageHistory: ChatMessage[]): Promise<string> {
    const HF_API_KEY = process.env.HF_API_KEY;
    
    if (!HF_API_KEY) {
      throw new Error('Chave da API do Hugging Face não configurada');
    }

    try {
      // Build messages array for chat completion
      const messages = [
        {
          role: "system",
          content: ALFRED_SYSTEM_PROMPT
        },
        // Add recent message history (last 6 messages for context)
        ...messageHistory.slice(-6).map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        })),
        {
          role: "user",
          content: userMessage
        }
      ];

      const response = await fetch(HF_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b:fireworks-ai",
          messages: messages
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const result = await response.json();
      return result.choices?.[0]?.message?.content || 'Desculpe, não consegui processar sua mensagem.';
    } catch (error) {
      console.error('Error calling Hugging Face API:', error);
      return 'Desculpe, estou com problemas técnicos. Tente novamente em alguns instantes.';
    }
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
    const rawResponse = await this.callHuggingFace(userMessage, messageHistory);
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
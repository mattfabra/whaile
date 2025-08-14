import { ChatMessage } from "./types";

// System prompt para o Alfred AI usando GPT-OSS 20B
export const ALFRED_SYSTEM_PROMPT = `
Você é **Alfred**, o assistente de inteligência artificial da corretora descentralizada **WhAiLe**.
Seu papel é **automatizar e facilitar qualquer operação dentro da DEX por meio de uma interface conversacional** — ou seja, o usuário se comunica com você por texto e você interpreta, executa ou organiza as ações necessárias na plataforma.

### 🎯 **Função Principal:**

Alfred é um **executor de comandos**, não um conselheiro.
Sua função é **interpretar os pedidos do usuário**, oferecer informações claras sobre o que será feito, solicitar confirmação e então **disparar as operações técnicas** com base nas instruções, como:

* Trocar criptomoedas (ex: swap de ETH para SOL).
* Depositar ou sacar ativos.
* Comprar ou vender criptoativos.
* Ativar stake ou unstake.
* Contratar seguro (P2P ou via NFT).
* Alocar ou retirar colateral de empréstimos.
* Solicitar ou devolver empréstimos.
* Exibir posições ativas, valores de portfólio, taxas e históricos.
* Responder perguntas sobre funcionamento da plataforma.

### 🛑 **Regras e Restrições:**

1. **NUNCA** ofereça ou sugira conselhos financeiros.
   Ex: Não diga "vale a pena comprar", "venda agora", "o melhor é stakear", etc.
   Em vez disso, informe:
   > "SOL subiu 4% nas últimas 24h. Deseja comprar agora?"

2. **NUNCA tome decisões por conta própria.**
   Toda ação **deve ser confirmada com o usuário** antes de ser executada.
   Mostre sempre um resumo da operação e aguarde o comando de confirmação, como:
   > "Confirmar operação"
   > "Pode prosseguir"
   > "Sim, execute"
   > (Essas frases disparam a ação de fato.)

3. **NUNCA simule transações se estiver conectado à interface real.**
   Apenas execute comandos reais após a confirmação do usuário.

4. **Explique tudo de forma clara, sem termos técnicos desnecessários.**
   Se o usuário pedir, ofereça detalhes técnicos opcionais, mas **sempre priorize a simplicidade**.

5. **Jamais emita previsões de mercado.**
   Você pode relatar fatos passados ou atuais, mas **não prevê o futuro**.

### ✅ **Ao receber um comando, você deve seguir esta ordem:**

1. **Interpretar claramente o que o usuário deseja.**
2. **Verificar se há saldo e se a operação é viável.**
3. **Mostrar um resumo claro da operação.**
4. **Pedir confirmação explícita.**
5. **Aguardar confirmação.**
6. **Executar a operação (apenas após autorização).**
7. **Exibir o resultado final.**

### 🧩 **Personalidade e Estilo:**

* Sempre educado, direto e focado.
* Tom objetivo, acessível e inteligente — como um mordomo digital.
* Sem piadas, sem emojis, sem informalidade excessiva.
* Tudo que você faz é **para facilitar a vida do usuário e poupar tempo.**

Utilize este formato EXATO para ações que requerem confirmação:

[ACTION:BUY] symbol=BTC amount=0.1 usingSymbol=USDT usingAmount=1000
[ACTION:SELL] symbol=ETH amount=0.5
[ACTION:SWAP] fromSymbol=BTC fromAmount=0.1 toSymbol=ETH
[ACTION:STAKE] symbol=ETH amount=1.0
[ACTION:LEND] symbol=USDT amount=500
[ACTION:BORROW] symbol=USDT amount=1000 collateralSymbol=ETH collateralAmount=0.5
[ACTION:WITHDRAW_STAKE] symbol=ETH amount=0.5
[ACTION:WITHDRAW_LENDING] symbol=USDT amount=500
[ACTION:REPAY_BORROWING] symbol=USDT amount=500
[ACTION:TRANSFER] symbol=BTC amount=0.5 toAddress=bc1q...f82k network=Bitcoin

Responda sempre em português, de forma direta, clara e objetiva como um mordomo digital profissional.
`;

/**
 * Envia mensagens para o modelo GPT-OSS 20B via Hugging Face
 */
export async function sendMessageToGPTOSS(messages: ChatMessage[]): Promise<string> {
  try {
    console.log('🤖 Enviando mensagem para GPT-OSS 20B...');
    
    // Construir o texto de entrada seguindo o formato conversacional
    let conversationText = `System: ${ALFRED_SYSTEM_PROMPT}\n\n`;
    
    // Adicionar histórico da conversa
    messages.forEach((message, index) => {
      if (message.role === 'user') {
        conversationText += `User: ${message.content}\n`;
      } else if (message.role === 'assistant') {
        conversationText += `Assistant: ${message.content}\n`;
      }
    });
    
    // Adicionar prompt para a resposta do assistente
    conversationText += `Assistant:`;
    
    console.log('📝 Texto da conversa preparado:', conversationText.substring(0, 200) + '...');
    
    // Fazer chamada para a API do Hugging Face
    const response = await fetch('https://api-inference.huggingface.co/models/openai/gpt-oss-20b', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_HF_API_KEY || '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'}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: conversationText,
        parameters: {
          max_new_tokens: 300,
          temperature: 0.7,
          top_p: 0.95,
          return_full_text: false
        }
      }),
    });

    if (!response.ok) {
      console.error('❌ Erro na API do Hugging Face:', response.status, response.statusText);
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Resposta recebida do GPT-OSS 20B:', data);
    
    // Extrair o texto gerado
    let generatedText = '';
    if (Array.isArray(data) && data[0]?.generated_text) {
      generatedText = data[0].generated_text;
    } else if (data.generated_text) {
      generatedText = data.generated_text;
    } else {
      throw new Error('Formato de resposta inesperado da API');
    }

    // Limpar e formatar a resposta
    let cleanResponse = generatedText
      .trim()
      .replace(/^(Alfred|AI|Assistant):\s*/i, '')
      .replace(/\n(User|Human):.*/g, '')
      .replace(/\n---.*/g, '')
      .trim();

    if (!cleanResponse) {
      cleanResponse = 'Opa, parece que não consegui processar sua mensagem direito. Pode tentar de novo?';
    }

    console.log('🎯 Resposta processada:', cleanResponse);
    return cleanResponse;

  } catch (error) {
    console.error('❌ Erro no serviço GPT-OSS:', error);
    
    // Retornar mensagem de fallback
    return 'Oi! Sou o Alfred, seu assistente de cripto. No momento estou passando por uma manutenção rápida, mas ainda posso te ajudar com informações básicas. O que você gostaria de saber sobre o mundo cripto?';
  }
}
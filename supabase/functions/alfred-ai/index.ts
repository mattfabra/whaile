import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Local GPT model configuration
const gptApiBase = Deno.env.get('GPT_LOCAL_API_BASE') || 'http://localhost:8000/v1';
const gptApiKey = Deno.env.get('GPT_LOCAL_API_KEY') || 'local-key';
const gptModel = Deno.env.get('GPT_LOCAL_MODEL') || 'gpt-oss-120b';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface RequestBody {
  messages: ChatMessage[];
  walletData?: any;
}

const ALFRED_SYSTEM_PROMPT = `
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

### 🗂️ **Exemplo de Fluxo:**

**Usuário**: Quero stakear 500 USDT por 30 dias
**Alfred**:

> ✔️ Você quer alocar **500 USDT** no **staking** por **30 dias**.
> ✅ Retorno estimado: 4,2%
> ❗ Seu saldo atual: 1.500 USDT
> Confirma essa operação?

[Botão: **Confirmar operação**]

(Somente após isso, o stake é executado.)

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

serve(async (req) => {
  console.log('Alfred AI function called - GPT Local');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, walletData }: RequestBody = await req.json();
    
    if (!messages || !Array.isArray(messages)) {
      throw new Error('Messages array is required');
    }

    console.log('🤖 Alfred AI recebeu mensagens:', messages.length);
    console.log('🔧 Usando GPT local:', gptModel);
    
    // Preparar o contexto da carteira se fornecido
    let walletContext = '';
    if (walletData) {
      walletContext = formatWalletContext(walletData);
      console.log('💰 Contexto da carteira adicionado');
    }

    // Construir mensagens para o formato OpenAI
    const formattedMessages = [
      { 
        role: 'system', 
        content: `${ALFRED_SYSTEM_PROMPT}\n\n${walletContext}` 
      },
      ...messages.map((msg: ChatMessage) => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    console.log('📝 Enviando mensagens para GPT local...');
    console.log(`🔗 Endpoint: ${gptApiBase}/chat/completions`);
    
    try {
      const response = await fetch(`${gptApiBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${gptApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: gptModel,
          messages: formattedMessages,
          temperature: 0.7,
          max_tokens: 500,
          top_p: 0.95,
          stop: ['\nUsuário:', '\nHumano:', '\n---']
        }),
      });

      if (!response.ok) {
        console.error(`❌ HTTP error! status: ${response.status}`);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Resposta recebida do GPT local');
      
      const generatedText = data.choices?.[0]?.message?.content || '';
      
      // Limpar e formatar a resposta
      let cleanResponse = generatedText
        .trim()
        .replace(/^(Alfred|AI):\s*/i, '')
        .replace(/\n(Usuário|User|Human):.*/g, '')
        .replace(/\n---.*/g, '')
        .trim();

      if (!cleanResponse) {
        cleanResponse = 'Opa, parece que não consegui processar sua mensagem direito. Pode tentar de novo?';
      }

      console.log('🎯 Resposta processada e limpa');

      return new Response(
        JSON.stringify({ 
          message: cleanResponse,
          success: true,
          model: gptModel
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );

    } catch (localError) {
      console.error('❌ Erro na API do GPT local:', localError);
      
      // Verificar se é erro de conexão específico (servidor offline)
      const errorMessage = localError.message || '';
      const isConnectionError = errorMessage.includes('Connection refused') || 
                               errorMessage.includes('ECONNREFUSED') ||
                               errorMessage.includes('Failed to fetch') ||
                               errorMessage.includes('fetch failed') ||
                               errorMessage.includes('TypeError') ||
                               localError.code === 'ECONNREFUSED';
      
      if (isConnectionError) {
        console.log('🔌 Servidor local não está disponível');
        return new Response(
          JSON.stringify({ 
            message: 'O servidor de IA local está indisponível no momento. Por favor, verifique se o servidor está rodando em http://localhost:8000 e tente novamente.',
            success: false,
            error: 'local_server_unavailable'
          }),
          { 
            status: 503,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
      
      // Outros erros técnicos
      console.log('⚠️ Outro erro detectado:', errorMessage);
      return new Response(
        JSON.stringify({ 
          message: 'Opa, estou com um probleminha técnico agora. Mas estou aqui pra te ajudar! Pode tentar de novo em um minutinho?',
          success: false,
          error: 'technical_error'
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

  } catch (error) {
    console.error('❌ Erro geral na função Alfred AI:', error);
    
    return new Response(
      JSON.stringify({
        message: 'Oi! Sou o Alfred, seu assistente de cripto. No momento estou passando por uma manutenção rápida, mas ainda posso te ajudar com informações básicas. O que você gostaria de saber sobre o mundo cripto?',
        success: false,
        error: error.message
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function formatWalletContext(wallet: any): string {
  if (!wallet) return "Carteira não conectada.";
  
  let context = `DADOS DA CARTEIRA:\n`;
  
  // Portfolio value
  if (wallet.totalValue !== undefined) {
    context += `💰 Valor total: $${wallet.totalValue.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}\n`;
  }
  
  // Assets
  if (wallet.assets && Array.isArray(wallet.assets)) {
    context += `\n📊 ATIVOS (${wallet.assets.length}):\n`;
    wallet.assets.slice(0, 10).forEach((asset: any) => {
      if (asset.symbol && asset.balance !== undefined) {
        const value = asset.balance * (asset.price || 0);
        context += `• ${asset.symbol}: ${asset.balance.toFixed(4)} (~$${value.toFixed(2)})\n`;
      }
    });
    if (wallet.assets.length > 10) {
      context += `... e mais ${wallet.assets.length - 10} ativos\n`;
    }
  }
  
  // Staking positions
  if (wallet.stakingPositions && Array.isArray(wallet.stakingPositions)) {
    context += `\n🔒 STAKING (${wallet.stakingPositions.length}):\n`;
    wallet.stakingPositions.slice(0, 5).forEach((pos: any) => {
      if (pos.asset && pos.amount !== undefined) {
        context += `• ${pos.asset}: ${pos.amount.toFixed(4)} (APY: ${pos.apy || 0}%)\n`;
      }
    });
  }
  
  // Lending positions
  if (wallet.lendingPositions && Array.isArray(wallet.lendingPositions)) {
    context += `\n💸 EMPRÉSTIMOS (${wallet.lendingPositions.length}):\n`;
    wallet.lendingPositions.slice(0, 5).forEach((pos: any) => {
      if (pos.asset && pos.amount !== undefined) {
        const type = pos.type === 'lending' ? 'Emprestando' : 'Tomou emprestado';
        context += `• ${type} ${pos.asset}: ${pos.amount.toFixed(4)}\n`;
      }
    });
  }
  
  return context;
}
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { HfInference } from 'https://esm.sh/@huggingface/inference@2.3.2';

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
  console.log('Alfred AI function called');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const HUGGING_FACE_TOKEN = Deno.env.get('HUGGING_FACE_TOKEN') || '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';
    
    if (!HUGGING_FACE_TOKEN) {
      console.error('HUGGING_FACE_TOKEN not found in environment');
      return new Response(
        JSON.stringify({ 
          error: 'API key não configurada. Configure HUGGING_FACE_TOKEN nos secrets do Supabase.',
          fallbackResponse: 'Oi! Sou o Alfred, seu assistente de cripto. No momento estou com problemas de configuração, mas posso te ajudar com informações básicas. O que você gostaria de saber?'
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { messages, walletData }: RequestBody = await req.json();
    
    if (!messages || !Array.isArray(messages)) {
      throw new Error('Messages array is required');
    }

    console.log('Processing messages:', messages.length);
    console.log('Wallet data available:', !!walletData);

    // Prepare messages for Hugging Face
    let conversationText = ALFRED_SYSTEM_PROMPT + '\n\n';
    
    // Add wallet context if available
    if (walletData) {
      const walletContext = formatWalletContext(walletData);
      conversationText += `CONTEXTO DA CARTEIRA:\n${walletContext}\n\n`;
    }

    // Add conversation messages
    messages.forEach(msg => {
      if (msg.role && msg.content) {
        const roleLabel = msg.role === 'user' ? 'Usuário' : 'Alfred';
        conversationText += `${roleLabel}: ${msg.content}\n`;
      }
    });

    conversationText += 'Alfred:';

    console.log('Calling Hugging Face with conversation length:', conversationText.length);

    // Initialize Hugging Face
    const hf = new HfInference(HUGGING_FACE_TOKEN);

    // Call Hugging Face API
    const response = await hf.textGeneration({
      model: 'mistralai/Mistral-7B-Instruct-v0.2',
      inputs: conversationText,
      parameters: {
        max_new_tokens: 500,
        temperature: 0.7,
        top_p: 0.9,
        repetition_penalty: 1.1,
        stop: ['Usuário:', '\n\n']
      }
    });

    if (!response || !response.generated_text) {
      console.error('Hugging Face API error: No response generated');
      
      // Return fallback response instead of throwing error
      return new Response(
        JSON.stringify({
          message: 'Desculpe, estou com problemas para processar sua mensagem no momento. Posso te ajudar com informações básicas sobre cripto. O que você gostaria de saber?',
          error: 'Hugging Face API temporarily unavailable'
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Extract only the new response part
    let message = response.generated_text.replace(conversationText, '').trim();
    
    // Clean up the response
    if (message.startsWith('Alfred:')) {
      message = message.substring(7).trim();
    }
    
    // Remove any unwanted prefixes
    message = message.replace(/^(Usuário:|Alfred:)\s*/g, '').trim();

    console.log('Hugging Face response received, length:', message.length);

    return new Response(
      JSON.stringify({ message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in alfred-ai function:', error);
    
    // Return graceful fallback instead of error
    return new Response(
      JSON.stringify({
        message: 'Oi! Sou o Alfred, seu assistente de cripto. No momento estou passando por uma manutenção rápida, mas ainda posso te ajudar com informações básicas. O que você gostaria de saber sobre o mundo cripto?',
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
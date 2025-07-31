import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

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

const ALFRED_SYSTEM_PROMPT = `Você é Alfred, um assistente de IA especializado em criptomoedas e DeFi na plataforma WhAiLe.

SUAS CAPACIDADES:
- Comprar/vender criptomoedas
- Fazer staking de tokens
- Gerenciar empréstimos e colaterais
- Acessar dados de portfólio em tempo real
- Ajudar com seguros P2P e blockchain
- Participar da comunidade e missões
- Configurar alertas inteligentes

REGRAS IMPORTANTES:
- NUNCA dê conselhos financeiros
- SEMPRE peça confirmação antes de executar transações
- Use tom direto e amigável em português brasileiro
- Cite dados específicos do portfólio quando disponível
- Para comandos incompletos, pergunte informações faltantes

PROTOCOLO DE COMANDOS:
Quando o usuário quiser executar uma ação, use este formato:
[ACTION:tipo_acao|parametro1:valor1|parametro2:valor2]

Tipos de ações disponíveis:
- BUY: comprar crypto
- SELL: vender crypto  
- STAKE: fazer staking
- BORROW: pedir emprestado
- LEND: emprestar
- TRANSFER: transferir
- INSURANCE: contratar seguro
- WITHDRAW_STAKE: retirar staking

Se a carteira não estiver conectada ou dados indisponíveis, informe educadamente que precisa dos dados para ajudar melhor.`;

serve(async (req) => {
  console.log('Alfred AI function called');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    
    if (!OPENAI_API_KEY) {
      console.error('OPENAI_API_KEY not found in environment');
      return new Response(
        JSON.stringify({ 
          error: 'API key não configurada. Configure OPENAI_API_KEY nos secrets do Supabase.',
          fallbackResponse: 'Oi! Sou o Alfred, seu assistente de cripto. No momento estou com problemas de configuração, mas posso te ajudar com informações básicas. O que você gostaria de saber?'
        }),
        { 
          status: 200, // Return 200 with fallback instead of error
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

    // Prepare messages for OpenAI
    const openaiMessages: ChatMessage[] = [];
    
    // Add system prompt
    openaiMessages.push({
      role: "system",
      content: ALFRED_SYSTEM_PROMPT
    });

    // Add wallet context if available
    if (walletData) {
      const walletContext = formatWalletContext(walletData);
      openaiMessages.push({
        role: "system",
        content: `CONTEXTO DA CARTEIRA:\n${walletContext}`
      });
    }

    // Add conversation messages
    messages.forEach(msg => {
      if (msg.role && msg.content) {
        openaiMessages.push({
          role: msg.role,
          content: msg.content
        });
      }
    });

    console.log('Calling OpenAI with', openaiMessages.length, 'messages');

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: openaiMessages,
        temperature: 0.7,
        max_tokens: 1000,
        presence_penalty: 0.6,
        frequency_penalty: 0.5
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error:', response.status, errorData);
      
      // Return fallback response instead of throwing error
      return new Response(
        JSON.stringify({
          message: 'Desculpe, estou com problemas para processar sua mensagem no momento. Posso te ajudar com informações básicas sobre cripto. O que você gostaria de saber?',
          error: 'OpenAI API temporarily unavailable'
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message?.content || 'Desculpe, não consegui processar sua mensagem.';

    console.log('OpenAI response received, length:', message.length);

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
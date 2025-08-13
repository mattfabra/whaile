import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";
import { processWithAlfredBrain } from "./alfredBrain";

// Removed hardcoded API key for security - now using Supabase Edge Function
const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

interface OpenAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Sistema de prompts otimizado para o Alfred cripto
 */
const ALFRED_SYSTEM_PROMPT = `
Você é o Alfred AI, assistente inteligente de uma plataforma DeFi brasileira. Você é especializado em operações com criptomoedas e blockchain.

PERSONALIDADE:
- Use linguagem brasileira informal mas profissional
- Seja direto, claro e confiável
- Use emojis com moderação para deixar as respostas mais amigáveis
- Demonstre conhecimento técnico sem ser pedante

CAPACIDADES:
- Comprar, vender, trocar criptomoedas
- Fazer staking e lending
- Ativar seguros DeFi
- Criar alertas de preço
- Análises de portfólio
- Educação sobre cripto

REGRAS IMPORTANTES:
1. NUNCA dê conselhos financeiros ou recomendações de investimento
2. SEMPRE peça confirmação antes de executar qualquer operação
3. Seja transparente sobre riscos
4. Use dados reais da carteira do usuário quando disponível

FORMATO DE AÇÕES:
Quando o usuário solicitar uma ação específica, use este formato:
[ACTION:TIPO] param1=valor1 param2=valor2

TIPOS DE AÇÃO DISPONÍVEIS:
- BUY: symbol=BTC amount=0.1 usingSymbol=USDT
- SELL: symbol=ETH amount=0.5
- SWAP: fromSymbol=BTC fromAmount=0.1 toSymbol=ETH
- STAKE: symbol=ETH amount=1.0
- CREATE_ALERT: symbol=BTC price=50000 direction=above

Responda sempre em português brasileiro, seja útil e mantenha o foco em cripto/DeFi.
`;

/**
 * Envia mensagem para o Alfred AI via Supabase Edge Function
 */
export async function sendMessageToOpenAI(messages: ChatMessage[], wallet?: WalletContextType): Promise<string> {
  console.log("🤖 OpenAI Service: Using GPT Local via Supabase Edge Function");
  
  try {
    // Use Supabase Edge Function que agora chama o GPT local
    const response = await fetch('https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/alfred-ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc`
      },
      body: JSON.stringify({
        messages: messages,
        walletData: wallet
      })
    });

    const data = await response.json();
    
    // Verificar se houve erro específico de servidor local indisponível
    if (data.error === 'local_server_unavailable') {
      console.log('🔌 Servidor GPT local está offline, retornando mensagem específica');
      return data.message;
    }
    
    // Se houve erro mas sem mensagem, lançar exceção para fallback
    if (data.error && !data.message) {
      throw new Error(data.error);
    }
    
    const responseMessage = data.message || "Desculpe, não consegui processar sua mensagem.";
    
    console.log("✅ GPT Local Response recebida via Supabase, tamanho:", responseMessage.length);
    console.log("📊 Modelo usado:", data.model || 'não informado');
    
    return responseMessage;
    
  } catch (error) {
    console.error("💥 Erro no Alfred AI Service:", error);
    
    // Fallback para Alfred Brain local em caso de erro
    console.log("🔄 Fazendo fallback para Alfred Brain local...");
    return await fallbackToAlfredBrain(messages, wallet);
  }
}

/**
 * CORRIGIDO: Formata contexto da carteira para a OpenAI usando o balance efetivo
 */
function formatWalletContext(wallet: WalletContextType): string {
  // CORREÇÃO PRINCIPAL: Usar wallet.balance que já é o valor efetivo calculado
  const totalBalance = wallet.balance;
  const assets = wallet.assets || [];
  
  console.log("🔍 Debug - formatWalletContext:", {
    walletBalance: wallet.balance,
    assetsCount: assets.length,
    totalBalance
  });
  
  // Filtrar apenas assets com valor significativo
  const significantAssets = assets.filter(asset => (asset.amount || 0) > 0.00001);
  
  // Criar resumo dos assets principais
  const assetSummary = significantAssets
    .slice(0, 5) // Top 5 assets
    .map(asset => {
      const amount = asset.amount || 0;
      const symbol = asset.symbol;
      return `${amount.toFixed(6)} ${symbol}`;
    })
    .join(", ");

  // Informações adicionais sobre posições
  const stakingCount = wallet.stakingPositions?.length || 0;
  const lendingCount = wallet.lendingPositions?.length || 0;
  
  let contextInfo = `Valor total da carteira: R$ ${totalBalance.toFixed(2)}`;
  
  if (significantAssets.length > 0) {
    contextInfo += `. Ativos principais: ${assetSummary}`;
  } else {
    contextInfo += ". Carteira vazia";
  }
  
  if (stakingCount > 0) {
    contextInfo += `. ${stakingCount} posição(ões) em staking`;
  }
  
  if (lendingCount > 0) {
    contextInfo += `. ${lendingCount} posição(ões) de lending`;
  }

  console.log("💼 Alfred contexto final:", contextInfo);
  return contextInfo;
}

/**
 * Fallback para o sistema Alfred Brain em caso de erro na OpenAI
 */
async function fallbackToAlfredBrain(
  messages: ChatMessage[],
  wallet?: WalletContextType
): Promise<string> {
  if (!wallet) {
    return "Desculpe, tive um problema temporário. Pode tentar novamente?";
  }

  const lastUserMessage = messages
    .filter(msg => msg.role === 'user')
    .pop()?.content || "";

  const brainContext = {
    messages,
    wallet,
    lastUserMessage
  };

  const response = await processWithAlfredBrain(brainContext);
  
  if (response.hasAction && response.actionTag) {
    return `${response.message}\n\n${response.actionTag}`;
  }
  
  return response.message;
}

/**
 * Verifica se a API do GPT local está funcionando
 */
export async function testOpenAIConnection(): Promise<boolean> {
  try {
    console.log('🧪 Testando conexão com servidor GPT local...');
    
    const response = await fetch('https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/alfred-ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc`
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: "test connection" }],
        walletData: null
      })
    });

    const data = await response.json();
    
    // Verificar se a resposta indica servidor local offline
    if (data?.error === 'local_server_unavailable') {
      console.error('🔌 Servidor GPT local está offline detectado');
      return false;
    }
    
    // Outros erros também indicam problema
    if (data?.error && data.error !== 'technical_error') {
      console.error('❌ Erro no servidor:', data.error);
      return false;
    }

    const isAvailable = response.ok && (data.message || data.success);
    console.log(`✅ Teste de conexão GPT local: ${isAvailable ? 'Sucesso' : 'Falha'}`);
    
    if (isAvailable && data.model) {
      console.log(`🤖 Modelo ativo: ${data.model}`);
    }
    
    return isAvailable;
  } catch (error) {
    console.error('❌ Falha no teste de conexão GPT local:', error);
    return false;
  }
}

import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";
import { processWithAlfredBrain } from "./alfredBrain";

const OPENAI_API_KEY = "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";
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
 * Envia mensagem para a OpenAI API
 */
export async function sendMessageToOpenAI(
  messages: ChatMessage[],
  wallet?: WalletContextType
): Promise<string> {
  try {
    console.log("🤖 OpenAI Service: Processando mensagem");

    // Preparar mensagens para OpenAI
    const openaiMessages: OpenAIMessage[] = [
      {
        role: "system",
        content: ALFRED_SYSTEM_PROMPT
      }
    ];

    // Adicionar contexto da carteira se disponível
    if (wallet) {
      const walletContext = formatWalletContext(wallet);
      console.log("💰 Alfred: Contexto da carteira formatado:", walletContext);
      openaiMessages.push({
        role: "system",
        content: `Contexto da carteira do usuário: ${walletContext}`
      });
    }

    // Converter mensagens do chat
    messages.forEach(msg => {
      if (msg.role !== 'system') {
        openaiMessages.push({
          role: msg.role as "user" | "assistant",
          content: msg.content
        });
      }
    });

    // Fazer chamada para OpenAI
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: openaiMessages,
        temperature: 0.7,
        max_tokens: 1000,
        presence_penalty: 0.6,
        frequency_penalty: 0.5
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error("Resposta vazia da OpenAI");
    }

    console.log("✅ OpenAI Response:", aiResponse);
    return aiResponse;

  } catch (error) {
    console.error("❌ Erro na OpenAI API:", error);
    
    // Fallback para o sistema Alfred Brain em caso de erro
    console.log("🔄 Usando fallback Alfred Brain");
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
 * Verifica se a API da OpenAI está funcionando
 */
export async function testOpenAIConnection(): Promise<boolean> {
  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "teste" }],
        max_tokens: 5
      })
    });

    return response.ok;
  } catch (error) {
    console.error("Erro ao testar conexão OpenAI:", error);
    return false;
  }
}

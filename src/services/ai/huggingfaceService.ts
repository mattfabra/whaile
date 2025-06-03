
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";
import { isGreeting, isEducationalQuestion } from "./utils";
import { detectSourceOnlyCommand, detectBuyCommand } from "./commandDetectors";
import { 
  handleEducationalQuestion, 
  processPortfolioReports, 
  processAlerts, 
  processInsurance, 
  processCommunity, 
  processContextualActions 
} from "./messageProcessors";
import { 
  processSellCommands, 
  processSwapCommands, 
  processStakingCommands, 
  processWithdrawStaking, 
  processPortfolioViewing, 
  processBalanceCheck, 
  processTransferCommands 
} from "./tradingProcessors";

// Função para extrair contexto das mensagens anteriores
function extractConversationContext(messages: ChatMessage[]) {
  const context = {
    waitingForCrypto: false,
    waitingForAmount: false,
    previousAction: null as string | null,
    sourceInfo: null as any,
    targetCrypto: null as string | null,
    lastAssistantQuestion: null as string | null
  };

  // Analisar as últimas 4 mensagens para entender o contexto
  const recentMessages = messages.slice(-4);
  
  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const msg = recentMessages[i];
    
    if (msg.role === 'assistant') {
      context.lastAssistantQuestion = msg.content;
      
      // Detectar se estava perguntando sobre crypto de destino
      if (/Em qual crypto você quer aplicar|Qual crypto você quer comprar|qual crypto.*quer.*investir/i.test(msg.content)) {
        context.waitingForCrypto = true;
        
        // Extrair informações de origem da pergunta do assistente
        const sourceMatch = msg.content.match(/(?:investir|usar)\s+([0-9,.]+)\s+([A-Z]+)|todo.*saldo.*de\s+([A-Z]+)/i);
        if (sourceMatch) {
          context.sourceInfo = {
            amount: sourceMatch[1] ? sourceMatch[1].replace(/[,.]/g, '') : "all",
            crypto: sourceMatch[2] || sourceMatch[3]
          };
        }
      }
      
      // Detectar se estava perguntando sobre quantidade
      if (/quanto.*quer.*investir|qual valor.*quer.*investir|me fala.*quanto/i.test(msg.content)) {
        context.waitingForAmount = true;
        
        // Extrair crypto de destino da pergunta
        const cryptoMatch = msg.content.match(/comprar\s+([A-Z]+)|quer\s+([A-Z]+)/i);
        if (cryptoMatch) {
          context.targetCrypto = cryptoMatch[1] || cryptoMatch[2];
        }
      }
      break;
    }
  }

  return context;
}

// Função para detectar resposta de continuidade
function detectContinuationResponse(message: string, context: any): string | null {
  const cleanMessage = message.trim().toLowerCase();
  
  // Se estava esperando nome de crypto e usuário respondeu com um nome
  if (context.waitingForCrypto) {
    const cryptoMatch = cleanMessage.match(/^(?:btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)$/i) ||
                        cleanMessage.match(/(?:quero|comprar|investir.*em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    
    if (cryptoMatch) {
      const targetCrypto = cryptoMatch[1] || cryptoMatch[0];
      const symbol = targetCrypto.toUpperCase();
      
      if (context.sourceInfo) {
        const { amount, crypto } = context.sourceInfo;
        
        if (amount === "all") {
          return `Massa! Vou usar todo seu saldo de ${crypto} pra comprar ${symbol}. Bora fazer essa compra? 🚀\n\n[ACTION:BUY] symbol=${symbol} usingCrypto=${crypto} useFullBalance=true`;
        } else {
          return `Show! Vou usar ${amount} ${crypto} pra comprar ${symbol}. Confirma essa compra? 🚀\n\n[ACTION:BUY] symbol=${symbol} usingCrypto=${crypto} usingAmount=${amount}`;
        }
      }
    }
  }
  
  // Se estava esperando quantidade e usuário respondeu com valor
  if (context.waitingForAmount && context.targetCrypto) {
    const amountMatch = cleanMessage.match(/([0-9,.]+)/);
    if (amountMatch) {
      const amount = amountMatch[1].replace(/[,.]/g, '');
      return `Perfeito! Vou comprar ${context.targetCrypto} usando R$ ${amount}. Bora fazer? 🚀\n\n[ACTION:BUY] symbol=${context.targetCrypto} usingAmount=${amount}`;
    }
  }
  
  return null;
}

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Enviando para Hugging Face API com modelo:", HF_MODEL_ID);
    
    // Verificar se já tem mensagem do sistema
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    // Só adicionar se não existir
    const formattedMessages = hasSystemMessage
      ? messages
      : [{ role: "system", content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Encontrar a última mensagem do usuário
    let lastUserMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessage = messages[i].content;
        break;
      }
    }
    
    // Encontrar a última mensagem do assistente
    let lastAssistantMessage = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        lastAssistantMessage = messages[i].content;
        break;
      }
    }
    
    // Extrair contexto da conversa
    const context = extractConversationContext(messages);
    
    // Verificar se o assistente estava pedindo confirmação
    const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
    const isConfirmationResponse = /Bora fazer/.test(lastAssistantMessage);
    const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale)\b/i.test(lastUserMessage);
    
    // Se o usuário confirmou e tinha ação pendente, executar
    if (isConfirmationResponse && isUserConfirming && actionMatch) {
      console.log("Usuário confirmou ação, retornando tag:", actionMatch[0]);
      return `Opa, bora lá então! Fazendo isso pra você agora... 🚀\n\n${actionMatch[0]}`;
    }
    
    // Verificar se é resposta de continuidade primeiro
    const continuationResponse = detectContinuationResponse(lastUserMessage, context);
    if (continuationResponse) {
      return continuationResponse;
    }
    
    // Verificar perguntas educacionais
    if (isEducationalQuestion(lastUserMessage)) {
      return handleEducationalQuestion(lastUserMessage);
    }
    
    // Detectar tipo de comando e gerar resposta apropriada
    if (isGreeting(lastUserMessage)) {
      return "Eae, tudo bem? 😊 Sou o Alfred, seu parceiro de cripto aqui na WhAiLe! Posso te ajudar com trades, staking, seguros, relatórios e muito mais. O que vamos fazer hoje?";
    }
    
    // Detectar comandos de origem de fundos
    const sourceOnlyCommand = detectSourceOnlyCommand(lastUserMessage);
    if (sourceOnlyCommand) {
      return sourceOnlyCommand;
    }
    
    // Sistema inteligente de detecção de comandos de compra
    const buyCommandResult = detectBuyCommand(lastUserMessage);
    if (buyCommandResult) {
      return buyCommandResult;
    }
    
    // Processar outros tipos de comandos
    const portfolioReport = processPortfolioReports(lastUserMessage);
    if (portfolioReport) return portfolioReport;
    
    const alerts = processAlerts(lastUserMessage);
    if (alerts) return alerts;
    
    const insurance = processInsurance(lastUserMessage);
    if (insurance) return insurance;
    
    const community = processCommunity(lastUserMessage);
    if (community) return community;
    
    const sellCommand = processSellCommands(lastUserMessage);
    if (sellCommand) return sellCommand;
    
    const swapCommand = processSwapCommands(lastUserMessage);
    if (swapCommand) return swapCommand;
    
    const stakingCommand = processStakingCommands(lastUserMessage);
    if (stakingCommand) return stakingCommand;
    
    const withdrawStaking = processWithdrawStaking(lastUserMessage);
    if (withdrawStaking) return withdrawStaking;
    
    const portfolioViewing = processPortfolioViewing(lastUserMessage);
    if (portfolioViewing) return portfolioViewing;
    
    const balanceCheck = processBalanceCheck(lastUserMessage);
    if (balanceCheck) return balanceCheck;
    
    const transferCommand = processTransferCommands(lastUserMessage);
    if (transferCommand) return transferCommand;
    
    const contextualAction = processContextualActions(lastUserMessage, messages);
    if (contextualAction) return contextualAction;
    
    // Respostas mais naturais para comandos incompletos
    if (/compr[ae][r]?|invest[ae][r]?|adquir[ae][r]?/i.test(lastUserMessage)) {
      const variations = [
        "Show! O que você quer comprar hoje?",
        "Massa! Qual crypto tá no seu radar?", 
        "Opa! Me conta qual você quer pegar e quanto vai investir?",
        "Tranquilo! Qual moeda você tá de olho?"
      ];
      return variations[Math.floor(Math.random() * variations.length)];
    }
    
    if (/vend[ae][r]?/i.test(lastUserMessage)) {
      return "Beleza! Qual crypto você quer vender e quanto?";
    }
    
    if (/troc[ae][r]?/i.test(lastUserMessage)) {
      return "Show! Quais moedas você quer trocar?";
    }
    
    // Resposta natural para comandos não reconhecidos
    const naturalResponses = [
      "Opa! Não entendi direito. Você quer comprar, vender, fazer staking ou outra coisa?",
      "Eae! Me explica melhor o que você quer fazer que eu te ajudo!",
      "Tranquilo! Pode repetir de outro jeito? Assim consigo te ajudar melhor.",
      "Show! Não captei. Você quer fazer algum trade, ver sua carteira ou outra coisa?"
    ];
    
    return naturalResponses[Math.floor(Math.random() * naturalResponses.length)];
    
  } catch (error) {
    console.error("Erro no serviço Hugging Face:", error);
    throw error;
  }
}

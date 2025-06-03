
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

// Lista de cryptos suportadas para melhor reconhecimento
const SUPPORTED_CRYPTOS = [
  "BTC", "Bitcoin", "ETH", "Ethereum", "SOL", "Solana", 
  "AVAX", "Avalanche", "ADA", "Cardano", "MATIC", "Polygon",
  "DOT", "Polkadot", "LINK", "Chainlink", "XRP", "Ripple",
  "USDT", "Tether", "USDC", "USD Coin", "DAI"
];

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
    
    // Verificar se o assistente estava pedindo confirmação
    const actionMatch = lastAssistantMessage.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
    const isConfirmationResponse = /Bora fazer/.test(lastAssistantMessage);
    const isUserConfirming = /\b(sim|confirmo|confirmar|confirma|pode|confirmado|claro|ok|yes|bora|vamos|vai|dale)\b/i.test(lastUserMessage);
    
    // Se o usuário confirmou e tinha ação pendente, executar
    if (isConfirmationResponse && isUserConfirming && actionMatch) {
      console.log("Usuário confirmou ação, retornando tag:", actionMatch[0]);
      return `Opa, bora lá então! Fazendo isso pra você agora... 🚀\n\n${actionMatch[0]}`;
    }
    
    // Verificar perguntas educacionais primeiro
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
    
    // Fallback amigável para comandos incompletos
    if (/compr[ae][r]?|vend[ae][r]?|troc[ae][r]?|envi[ae][r]?|transfer[ae][r]?/i.test(lastUserMessage)) {
      if (!(/quanto|valor|[0-9]/.test(lastUserMessage))) {
        if (/compr[ae][r]?|adquir[ae][r]?/i.test(lastUserMessage)) {
          if (/btc|bitcoin/i.test(lastUserMessage)) {
            return "Show! Bitcoin é sempre uma boa. Quanto BTC você quer comprar? Ou qual valor em reais você quer investir?";
          } else if (/eth|ethereum/i.test(lastUserMessage)) {
            return "Massa! Ethereum tá sempre em alta. Quanto ETH você quer ou qual valor você quer investir?";
          } else if (/sol|solana/i.test(lastUserMessage)) {
            return "Opa! Solana é uma boa pedida. Quanto SOL você quer ou qual grana você quer colocar?";
          } else {
            return "Tranquilo! Qual crypto você quer comprar e por quanto?";
          }
        }
        else if (/vend[ae][r]?/i.test(lastUserMessage)) {
          return "Beleza! Me fala qual crypto e quanto você quer vender?";
        }
        else if (/troc[ae][r]?/i.test(lastUserMessage)) {
          return "Show! Quais moedas você quer trocar e em qual quantidade?";
        }
      }
    }
    
    // Fallback amigável para comandos não reconhecidos
    return "Eae! Como seu parceiro de cripto, posso te ajudar com:\n\n💰 **Trades**: comprar, vender, trocar\n📈 **Investimentos**: staking, empréstimos\n🛡️ **Seguros**: proteção P2P pra tudo\n📊 **Relatórios**: como tá sua carteira\n🔔 **Alertas**: te aviso quando o preço bater\n👥 **Comunidade**: posts e interações\n\nO que vamos fazer hoje? 😊";
    
  } catch (error) {
    console.error("Erro no serviço Hugging Face:", error);
    throw error;
  }
}

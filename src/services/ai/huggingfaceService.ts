
import { ChatMessage } from "./types";
import { HF_SYSTEM_PROMPT } from "./huggingface-config";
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
import { 
  extractConversationContext,
  ConversationContext 
} from "./conversationContext";
import { 
  detectContinuationResponse, 
  detectSimpleCryptoResponse, 
  detectUserConfirmation 
} from "./responseDetectors";
import { 
  generateContextualResponse, 
  generateFallbackResponse 
} from "./responseGenerators";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Enviando para Hugging Face API");
    
    // Verificar se já tem mensagem do sistema
    const hasSystemMessage = messages.some(msg => msg.role === 'system');
    
    // Só adicionar se não existir
    const formattedMessages = hasSystemMessage
      ? messages
      : [{ role: "system", content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Encontrar as últimas mensagens
    let lastUserMessage = "";
    let lastAssistantMessage = "";
    
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user' && !lastUserMessage) {
        lastUserMessage = messages[i].content;
      }
      if (messages[i].role === 'assistant' && !lastAssistantMessage) {
        lastAssistantMessage = messages[i].content;
      }
      if (lastUserMessage && lastAssistantMessage) break;
    }
    
    // Extrair contexto da conversa
    const context = extractConversationContext(messages);
    
    // Verificar se o usuário confirmou uma ação
    const confirmationResponse = detectUserConfirmation(lastUserMessage, lastAssistantMessage);
    if (confirmationResponse) {
      return confirmationResponse;
    }
    
    // Verificar se é apenas nome de crypto como resposta
    const simpleCryptoResponse = detectSimpleCryptoResponse(lastUserMessage, messages);
    if (simpleCryptoResponse) {
      return simpleCryptoResponse;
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
    
    // Tentar gerar resposta contextual para comandos incompletos
    const contextualResponse = generateContextualResponse(lastUserMessage, messages);
    if (contextualResponse) {
      return contextualResponse;
    }
    
    // Resposta final para comandos não reconhecidos
    return generateFallbackResponse();
    
  } catch (error) {
    console.error("Erro no serviço Hugging Face:", error);
    throw error;
  }
}

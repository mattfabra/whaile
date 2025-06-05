
import { ChatMessage } from "./types";
import { WalletContextType } from "@/types/wallet";
import { analyzeConversationMemory } from "./conversationMemory";
import { detectUserIntention } from "./intentionDetector";
import { generateContextualResponse } from "./responseGenerator";
import { generateActionIfComplete } from "./actionGenerator";
import { getWalletSummary } from "./walletIntegration";

export interface AlfredBrainContext {
  messages: ChatMessage[];
  wallet: WalletContextType;
  lastUserMessage: string;
}

export interface AlfredResponse {
  message: string;
  hasAction: boolean;
  actionTag?: string;
}

/**
 * MELHORADO: Núcleo central da IA Alfred com memória conversacional aprimorada
 */
export async function processWithAlfredBrain(context: AlfredBrainContext): Promise<AlfredResponse> {
  console.log("🧠 Alfred Brain: Processando mensagem com contexto completo");
  console.log("📝 Última mensagem do usuário:", context.lastUserMessage);
  console.log("📊 Total de mensagens no contexto:", context.messages.length);
  
  // 1. Analisar memória conversacional
  const conversationMemory = analyzeConversationMemory(context.messages);
  
  // 2. Obter dados da carteira em tempo real
  const walletData = getWalletSummary(context.wallet);
  
  // 3. Detectar intenção do usuário com contexto
  const userIntention = detectUserIntention(
    context.lastUserMessage,
    conversationMemory,
    walletData
  );
  
  console.log("🎯 Intenção detectada:", userIntention);
  console.log("🧠 Estado da conversa:", userIntention.context.conversationState);
  console.log("📋 Informações coletadas:", {
    crypto: userIntention.targetCrypto,
    amount: userIntention.amount,
    lockPeriod: userIntention.lockPeriod,
    needsMoreInfo: userIntention.needsMoreInfo
  });
  
  // 4. Gerar resposta contextual baseada em dados reais
  const response = generateContextualResponse(
    userIntention,
    conversationMemory,
    walletData,
    context.lastUserMessage
  );
  
  // 5. Verificar se deve gerar ação automática
  const actionResult = generateActionIfComplete(userIntention, walletData);
  
  if (actionResult.shouldGenerate) {
    console.log("✅ Gerando ação:", actionResult.actionTag);
    return {
      message: response,
      hasAction: true,
      actionTag: actionResult.actionTag
    };
  }
  
  console.log("💬 Resposta sem ação:", response);
  return {
    message: response,
    hasAction: false
  };
}

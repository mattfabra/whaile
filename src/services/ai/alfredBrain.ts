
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
 * CORRIGIDO: Núcleo central da IA Alfred com gestão robusta de contexto de staking
 */
export async function processWithAlfredBrain(context: AlfredBrainContext): Promise<AlfredResponse> {
  console.log("🧠 Alfred Brain: Processando mensagem com contexto completo");
  console.log("📝 Última mensagem do usuário:", context.lastUserMessage);
  console.log("📊 Total de mensagens no contexto:", context.messages.length);
  
  try {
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
    
    console.log("🎯 Intenção detectada:", {
      action: userIntention.action,
      crypto: userIntention.targetCrypto,
      amount: userIntention.amount,
      lockPeriod: userIntention.lockPeriod,
      isFollowUp: userIntention.context.isFollowUp,
      conversationState: userIntention.context.conversationState,
      needsMoreInfo: userIntention.needsMoreInfo
    });
    
    // 4. CRÍTICO: Verificar se temos informação completa para gerar ação
    const isStakingComplete = userIntention.action === 'STAKE' && 
                             userIntention.targetCrypto && 
                             userIntention.amount && 
                             userIntention.lockPeriod;
    
    const isOtherActionComplete = userIntention.action !== 'STAKE' && 
                                 userIntention.targetCrypto && 
                                 userIntention.amount;
    
    // 5. Gerar resposta contextual baseada em dados reais
    const response = generateContextualResponse(
      userIntention,
      conversationMemory,
      walletData,
      context.lastUserMessage
    );
    
    // 6. CORRIGIDO: Verificar se deve gerar ação automática
    if ((isStakingComplete || isOtherActionComplete) && userIntention.confidence >= 0.8) {
      const actionResult = generateActionIfComplete(userIntention, walletData);
      
      if (actionResult.shouldGenerate) {
        console.log("✅ Gerando ação completa:", actionResult.actionTag);
        return {
          message: response,
          hasAction: true,
          actionTag: actionResult.actionTag
        };
      }
    }
    
    console.log("💬 Resposta sem ação - ainda coletando informações");
    return {
      message: response,
      hasAction: false
    };
    
  } catch (error) {
    console.error("💥 Erro no Alfred Brain:", error);
    return {
      message: "Ops! Tive um problema ao processar sua mensagem. Pode tentar novamente?",
      hasAction: false
    };
  }
}


import { UserIntention } from "./intentionDetector";
import { ConversationMemory } from "./conversationMemory";
import { WalletSummary, formatWalletForResponse } from "./walletIntegration";

/**
 * MELHORADO: Gera resposta contextual considerando memória e intenção
 */
export function generateContextualResponse(
  intention: UserIntention,
  memory: ConversationMemory,
  walletData: WalletSummary,
  userMessage: string
): string {
  console.log("💬 Generating response for intention:", intention.action);
  console.log("🔄 Conversation state:", intention.context.conversationState);
  console.log("📋 Intention details:", {
    crypto: intention.targetCrypto,
    amount: intention.amount,
    lockPeriod: intention.lockPeriod,
    needsMoreInfo: intention.needsMoreInfo,
    isFollowUp: intention.context.isFollowUp
  });
  
  // CRÍTICO: Se é um follow-up e temos info completa, gerar confirmação (não ação direta)
  if (intention.context.isFollowUp && !intention.needsMoreInfo && intention.context.conversationState === 'completing') {
    console.log("✅ Generating action confirmation response");
    return generateActionConfirmationResponse(intention, walletData);
  }
  
  // CORRIGIDO: Para nova ação completa, também gerar confirmação
  if (!intention.context.isFollowUp && !intention.needsMoreInfo && intention.context.conversationState === 'completing') {
    console.log("✅ Generating action confirmation response for complete new action");
    return generateActionConfirmationResponse(intention, walletData);
  }
  
  // CORRIGIDO: Se é follow-up mas ainda falta info, gerar pergunta específica
  if (intention.context.isFollowUp && intention.needsMoreInfo) {
    console.log("❓ Generating follow-up response for missing info");
    return generateFollowUpResponse(intention, memory, walletData);
  }
  
  // Para novas ações incompletas
  switch (intention.action) {
    case 'STAKE':
      console.log("🎯 Generating staking response");
      return generateStakingResponse(intention, walletData);
    
    case 'BUY':
      return generateBuyResponse(intention, walletData);
    
    case 'SELL':
      return generateSellResponse(intention, walletData);
    
    case 'UNKNOWN':
      return generateUnknownActionResponse(userMessage, walletData, memory);
    
    default:
      return generateGenericResponse(walletData);
  }
}

/**
 * NOVO: Gera resposta de confirmação quando ação está pronta (mas não executa)
 */
function generateActionConfirmationResponse(intention: UserIntention, walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  switch (intention.action) {
    case 'STAKE':
      const lockPeriodText = intention.lockPeriod ? `por ${intention.lockPeriod} dias` : '';
      return `Perfeito! Vou aplicar ${intention.amount} ${intention.targetCrypto} em staking ${lockPeriodText} pra render juros! Confirma?`;
    
    case 'BUY':
      return `Show! Vou comprar ${intention.amount} de ${intention.targetCrypto} pra você! Confirma?`;
    
    default:
      return `Pronto! Vou executar essa operação pra você. Confirma?`;
  }
}

/**
 * CORRIGIDO: Gera resposta para follow-ups que ainda precisam de info
 */
function generateFollowUpResponse(intention: UserIntention, memory: ConversationMemory, walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  console.log("🔍 Generating follow-up response:", {
    action: intention.action,
    crypto: intention.targetCrypto,
    amount: intention.amount,
    lockPeriod: intention.lockPeriod,
    previouslyAskedFor: intention.context.previouslyAskedFor
  });
  
  // CORRIGIDO: Se estamos no STAKE e temos crypto + amount, mas falta período de bloqueio
  if (intention.action === 'STAKE' && intention.targetCrypto && intention.amount && !intention.lockPeriod) {
    console.log("🎯 STAKE follow-up: asking for lock period");
    return `Ótimo! ${intention.amount} ${intention.targetCrypto} em staking. Por quanto tempo você quer bloquear? (ex: 30 dias, 3 meses)`;
  }
  
  // Se temos crypto mas falta amount
  if (intention.targetCrypto && !intention.amount) {
    switch (intention.action) {
      case 'STAKE':
        return `Ótimo! ${intention.targetCrypto} é uma boa escolha para staking. Quanto você quer aplicar? Sua carteira: ${walletInfo}.`;
      
      case 'BUY':
        return `Massa! Quanto de ${intention.targetCrypto} você quer comprar? Sua carteira: ${walletInfo}.`;
      
      default:
        return `Perfeito! Quanto você quer investir em ${intention.targetCrypto}?`;
    }
  }
  
  // Se falta crypto
  if (!intention.targetCrypto && intention.action) {
    switch (intention.action) {
      case 'STAKE':
        return `Show! Qual crypto você quer colocar em staking para render? Você tem ${walletInfo}.`;
      
      default:
        return `Qual crypto você quer? Sua carteira: ${walletInfo}.`;
    }
  }
  
  return `Me fala mais detalhes pra eu te ajudar certinho!`;
}

/**
 * MELHORADO: Resposta específica para staking
 */
function generateStakingResponse(intention: UserIntention, walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  if (intention.targetCrypto && intention.amount && intention.lockPeriod) {
    const lockPeriodText = `por ${intention.lockPeriod} dias`;
    return `Perfeito! Vou aplicar ${intention.amount} ${intention.targetCrypto} em staking ${lockPeriodText} pra render juros! Confirma?`;
  }
  
  if (intention.targetCrypto && intention.amount) {
    return `Ótimo! ${intention.amount} ${intention.targetCrypto} em staking. Por quanto tempo você quer bloquear? (ex: 30 dias, 3 meses)`;
  }
  
  if (intention.targetCrypto) {
    return `Ótimo! ${intention.targetCrypto} é uma boa para staking. Quanto você quer aplicar? Você tem ${walletInfo}.`;
  }
  
  return `Show! Vou te ajudar com staking. Qual crypto você quer colocar para render? Você tem ${walletInfo}.`;
}

/**
 * Resposta para compras
 */
function generateBuyResponse(intention: UserIntention, walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  if (intention.targetCrypto && intention.amount) {
    return `Massa! Vou comprar ${intention.amount} de ${intention.targetCrypto} pra você!`;
  }
  
  if (intention.targetCrypto) {
    return `Boa escolha! Quanto de ${intention.targetCrypto} você quer comprar? Você tem ${walletInfo}.`;
  }
  
  return `Show! Qual crypto você quer comprar? Você tem ${walletInfo}.`;
}

function generateSellResponse(intention: UserIntention, walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  return `Certo! Vou te ajudar a vender. Qual crypto e quanto? Você tem ${walletInfo}.`;
}

function generateUnknownActionResponse(userMessage: string, walletData: WalletSummary, memory: ConversationMemory): string {
  const walletInfo = formatWalletForResponse(walletData);
  
  // Se temos ação em progresso, dar contexto
  if (memory.conversationFlow.actionInProgress) {
    switch (memory.conversationFlow.actionInProgress) {
      case 'STAKE':
        return `Entendi que você quer fazer staking. Me fala qual crypto e quanto você quer aplicar? Você tem ${walletInfo}.`;
      
      case 'BUY':
        return `Beleza! Você quer comprar. Qual crypto e quanto? Você tem ${walletInfo}.`;
      
      default:
        return `Pode detalhar? Assim consigo te ajudar certinho. Sua carteira tem ${walletInfo}. ✨`;
    }
  }
  
  return `Opa! Quer comprar, vender, fazer staking, ou ver sua carteira? Você tem ${walletInfo}. 🤔`;
}

function generateGenericResponse(walletData: WalletSummary): string {
  const walletInfo = formatWalletForResponse(walletData);
  return `Oi! Como posso te ajudar hoje? Você tem ${walletInfo}. 😊`;
}

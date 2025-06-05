
import { UserIntention } from "./intentionDetector";
import { WalletSummary } from "./walletIntegration";

export interface ActionGenerationResult {
  shouldGenerate: boolean;
  actionTag?: string;
}

/**
 * MELHORADO: Verifica se deve gerar ação com base na intenção e dados
 */
export function generateActionIfComplete(
  intention: UserIntention,
  walletData: WalletSummary
): ActionGenerationResult {
  console.log("🎬 Checking if should generate action:", intention);
  
  // Só gerar ação se temos confiança alta e info completa
  if (intention.confidence < 0.8 || intention.needsMoreInfo) {
    console.log("❌ Not generating action - low confidence or missing info");
    return { shouldGenerate: false };
  }
  
  // Verificar se temos todos os parâmetros necessários
  if (!intention.targetCrypto || !intention.amount) {
    console.log("❌ Not generating action - missing required params");
    return { shouldGenerate: false };
  }
  
  // Gerar tag de ação baseada na intenção
  let actionTag = '';
  
  switch (intention.action) {
    case 'STAKE':
      // Para staking, assumir APY padrão de 5%
      actionTag = `[ACTION:STAKE|symbol=${intention.targetCrypto}|amount=${intention.amount}|apy=5]`;
      break;
    
    case 'BUY':
      actionTag = `[ACTION:BUY|symbol=${intention.targetCrypto}|amount=${intention.amount}|usingCrypto=USDT]`;
      break;
    
    case 'SELL':
      actionTag = `[ACTION:SELL|symbol=${intention.targetCrypto}|amount=${intention.amount}]`;
      break;
    
    case 'SWAP':
      if (intention.sourceCrypto) {
        actionTag = `[ACTION:SWAP|fromSymbol=${intention.sourceCrypto}|toSymbol=${intention.targetCrypto}|fromAmount=${intention.amount}]`;
      } else {
        return { shouldGenerate: false };
      }
      break;
    
    default:
      console.log("❌ Unknown action type:", intention.action);
      return { shouldGenerate: false };
  }
  
  console.log("✅ Generating action:", actionTag);
  return {
    shouldGenerate: true,
    actionTag
  };
}

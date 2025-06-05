
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeStakeAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createStakingPosition: (symbol: string, amount: number, apy: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  
  console.log("🎯 STAKE action - showing confirmation dialog with params:", params);
  
  // NOVO: Ao invés de executar, mostrar o diálogo de confirmação
  if (params.symbol && params.amount) {
    // Trigger o evento para abrir o StakeTokensDialog com os dados
    const stakingEvent = new CustomEvent('open-staking-dialog', {
      detail: {
        asset: params.symbol,
        amount: params.amount,
        lockPeriod: params.lockPeriod || '30', // Default 30 dias
        apy: params.apy || '5' // Default 5%
      }
    });
    window.dispatchEvent(stakingEvent);
    
    // Adicionar mensagem de confirmação
    const confirmationMessage = `✅ Abrindo confirmação para stake de ${params.amount} ${params.symbol} por ${params.lockPeriod || '30'} dias com APY de ${params.apy || '5'}%`;
    
    setMessages(prev => [...prev, { role: "assistant", content: confirmationMessage }]);
    
    return {
      success: true,
      message: confirmationMessage
    };
  } else {
    const errorMessage = "Parâmetros incompletos para staking";
    setMessages(prev => [...prev, { role: "assistant", content: `❌ ${errorMessage}` }]);
    
    return {
      success: false,
      message: errorMessage,
      errorMessage
    };
  }
}

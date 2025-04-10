
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeStakeAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createStakingPosition: (symbol: string, amount: number, apy: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount) {
      const apy = params.apy ? Number(params.apy) : 5; // Default APY is 5%
      createStakingPosition(params.symbol, Number(params.amount), apy);
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const stakeConfirmation = success
    ? `✅ Ação concluída: Stake\n- Ativo: ${params.amount} ${params.symbol}\n- APY: ${params.apy || "5"}%\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: stakeConfirmation }]);
  
  return {
    success,
    message: stakeConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

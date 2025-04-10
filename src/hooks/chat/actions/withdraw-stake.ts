
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeWithdrawStakeAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  withdrawStaking: (id: string, amount: number) => void,
  stakingPositions: Array<{ id: string; asset: string }>
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol) {
      // Find staking position by symbol
      const position = stakingPositions.find(pos => pos.asset === params.symbol);
      if (position) {
        withdrawStaking(position.id, Number(params.amount));
      } else {
        success = false;
        errorMessage = `Nenhuma posição de staking encontrada para ${params.symbol}`;
      }
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const withdrawStakeConfirmation = success
    ? `✅ Ação concluída: Retirada de Stake\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: withdrawStakeConfirmation }]);
  
  return {
    success,
    message: withdrawStakeConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

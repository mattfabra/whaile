
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

export function executeLendAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createLendingPosition: (symbol: string, amount: number, apy: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount) {
      const apy = 3; // Example APY
      createLendingPosition(params.symbol, Number(params.amount), apy);
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const lendConfirmation = success
    ? `✅ Ação concluída: Lending\n- Ativo: ${formatStakingNumber(Number(params.amount))} ${params.symbol}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: lendConfirmation }]);
  
  return {
    success,
    message: lendConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

export function executeWithdrawLendingAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  withdrawLending: (id: string, amount: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.id && params.amount) {
      withdrawLending(params.id, Number(params.amount));
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const withdrawLendingConfirmation = success
    ? `✅ Ação concluída: Retirada de Lending\n- Quantia: ${formatStakingNumber(Number(params.amount))}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: withdrawLendingConfirmation }]);
  
  return {
    success,
    message: withdrawLendingConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

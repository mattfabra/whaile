
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

export function executeBorrowAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createBorrowingPosition: (
    symbol: string, 
    amount: number,
    apr: number,
    collateralSymbol: string,
    collateralAmount: number
  ) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount && params.collateralSymbol && params.collateralAmount) {
      const apr = 7; // Example APR
      createBorrowingPosition(
        params.symbol, 
        Number(params.amount),
        apr,
        params.collateralSymbol,
        Number(params.collateralAmount)
      );
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const borrowConfirmation = success
    ? `✅ Ação concluída: Empréstimo\n- Ativo: ${formatStakingNumber(Number(params.amount))} ${params.symbol}\n- Colateral: ${formatStakingNumber(Number(params.collateralAmount))} ${params.collateralSymbol}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: borrowConfirmation }]);
  
  return {
    success,
    message: borrowConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

export function executeRepayBorrowingAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  repayBorrowing: (id: string, amount: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.id && params.amount) {
      repayBorrowing(params.id, Number(params.amount));
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const repayConfirmation = success
    ? `✅ Ação concluída: Pagamento\n- Quantia: ${formatStakingNumber(Number(params.amount))}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: repayConfirmation }]);
  
  return {
    success,
    message: repayConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

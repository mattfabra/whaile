import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { getTokenAPY } from "@/services/crypto/lending";  // Updated import

export function executeLendAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createLendingPosition: (symbol: string, amount: number, apy: number) => Promise<boolean>
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount) {
      // Get current APY for the token
      const apy = getTokenAPY(params.symbol);
      
      // Create the lending position
      createLendingPosition(params.symbol, Number(params.amount), apy)
        .then(result => {
          if (!result) {
            setMessages(prev => [
              ...prev, 
              { 
                role: "assistant", 
                content: `❌ Ação falhou: Não foi possível criar a posição de empréstimo. Verifique seu saldo.` 
              }
            ]);
          }
        })
        .catch(err => {
          console.error("Error in lend action:", err);
          setMessages(prev => [
            ...prev, 
            { 
              role: "assistant", 
              content: `❌ Ação falhou: ${err.message || 'Erro ao processar empréstimo'}` 
              }
          ]);
        });
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const lendConfirmation = success
    ? `✅ Ação concluída: Lending\n- Ativo: ${formatStakingNumber(Number(params.amount))} ${params.symbol}\n- APY: ${getTokenAPY(params.symbol)}%\n- Hora: ${formattedTime}`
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
  withdrawLending: (id: string, amount: number) => Promise<boolean>
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.id && params.amount) {
      // Execute withdrawal
      withdrawLending(params.id, Number(params.amount))
        .then(result => {
          if (!result) {
            setMessages(prev => [
              ...prev, 
              { 
                role: "assistant", 
                content: `❌ Ação falhou: Não foi possível processar o resgate. Verifique se o pool tem liquidez suficiente.` 
              }
            ]);
          }
        })
        .catch(err => {
          console.error("Error in withdraw lending action:", err);
          setMessages(prev => [
            ...prev, 
            { 
              role: "assistant", 
              content: `❌ Ação falhou: ${err.message || 'Erro ao processar resgate'}` 
            }
          ]);
        });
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

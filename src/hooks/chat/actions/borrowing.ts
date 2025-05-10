
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { calculateRequiredCollateral, FIXED_LTV_RATIO } from "@/services/crypto/ltvService";

export function executeBorrowAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  createBorrowingPosition: (
    symbol: string, 
    amount: number,
    apr: number,
    collateralSymbol: string,
    collateralAmount: number
  ) => Promise<boolean>
): ActionExecutionResult {
  const { setMessages, formattedTime, toast } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount && params.collateralSymbol && params.collateralAmount) {
      const apr = 7; // Example APR
      
      // Convert amounts to numbers
      const borrowAmount = Number(params.amount);
      const collateralAmount = Number(params.collateralAmount);
      
      // Execute the borrowing operation
      createBorrowingPosition(
        params.symbol, 
        borrowAmount,
        apr,
        params.collateralSymbol,
        collateralAmount
      ).then(result => {
        if (!result) {
          setMessages(prev => [
            ...prev, 
            { 
              role: "assistant", 
              content: `❌ Ação falhou: Não foi possível criar a posição de empréstimo. Verifique se o colateral é suficiente (LTV de ${FIXED_LTV_RATIO * 100}%).` 
            }
          ]);
        }
      }).catch(err => {
        console.error("Error in borrow action:", err);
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
  
  const borrowConfirmation = success
    ? `✅ Ação concluída: Empréstimo\n- Ativo: ${formatStakingNumber(Number(params.amount))} ${params.symbol}\n- Colateral: ${formatStakingNumber(Number(params.collateralAmount))} ${params.collateralSymbol}\n- LTV: ${FIXED_LTV_RATIO * 100}%\n- Hora: ${formattedTime}`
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
  repayBorrowing: (id: string, amount: number) => Promise<boolean>
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.id && params.amount) {
      // Convert amount to number
      const repayAmount = Number(params.amount);
      
      // Execute the repayment operation
      repayBorrowing(params.id, repayAmount)
        .then(result => {
          if (!result) {
            setMessages(prev => [
              ...prev, 
              { 
                role: "assistant", 
                content: `❌ Ação falhou: Não foi possível processar o pagamento. Verifique se você tem saldo suficiente.` 
              }
            ]);
          }
        })
        .catch(err => {
          console.error("Error in repay action:", err);
          setMessages(prev => [
            ...prev, 
            { 
              role: "assistant", 
              content: `❌ Ação falhou: ${err.message || 'Erro ao processar pagamento'}` 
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

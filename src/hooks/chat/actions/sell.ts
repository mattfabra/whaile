
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeSellAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  sellAsset: (symbol: string, amount: number, price: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && params.amount) {
      const price = 0; // Default price
      sellAsset(params.symbol, Number(params.amount), price);
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const sellConfirmation = success
    ? `✅ Ação concluída: Venda\n- Ativo: ${params.amount} ${params.symbol}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: sellConfirmation }]);
  
  return {
    success,
    message: sellConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

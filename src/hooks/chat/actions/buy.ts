
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeBuyAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  buyAsset: (symbol: string, name: string, amount: number, usingAmount: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.symbol && (params.amount || params.usingAmount)) {
      const amount = Number(params.amount || 0);
      const usingAmount = Number(params.usingAmount || 0);
      
      buyAsset(
        params.symbol,
        params.symbol, // Using symbol as name
        amount,
        usingAmount
      );
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const buyConfirmation = success
    ? `✅ Ação concluída: Compra\n- Ativo: ${params.amount || "~"} ${params.symbol}\n- Usando: ${params.usingAmount || "~"} ${params.usingSymbol || "USDT"}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: buyConfirmation }]);
  
  return {
    success,
    message: buyConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

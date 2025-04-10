
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeSwapAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  sellAsset: (symbol: string, amount: number, price: number) => void,
  buyAsset: (symbol: string, name: string, amount: number, usingAmount: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime } = context;
  let success = true;
  let errorMessage = "";
  
  try {
    if (params.fromSymbol && params.fromAmount && params.toSymbol) {
      // First sell the selected crypto
      const fromAmount = Number(params.fromAmount);
      const fromPrice = 1000; // Example price
      
      sellAsset(params.fromSymbol, fromAmount, fromPrice);
      
      // Then buy the target crypto with equivalent value
      const valueToSwap = fromAmount * fromPrice;
      const toPrice = 100; // Example price
      const toAmount = valueToSwap / toPrice;
      
      buyAsset(params.toSymbol, params.toSymbol, toAmount, valueToSwap);
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  const swapConfirmation = success
    ? `✅ Ação concluída: Swap\n- De: ${params.fromAmount} ${params.fromSymbol}\n- Para: ${params.toSymbol}\n- Hora: ${formattedTime}`
    : `❌ Ação falhou: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: swapConfirmation }]);
  
  return {
    success,
    message: swapConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

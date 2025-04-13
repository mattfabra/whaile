
import { ActionExecutionContext, ActionExecutionResult } from "./types";

export function executeBuyAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime, refreshPortfolio } = context;
  let success = true;
  let errorMessage = "";
  let actionDetails = "";
  
  try {
    if (params.symbol && params.amount) {
      // Extract parameters
      const symbol = params.symbol;
      const amount = Number(params.amount);
      const name = params.name || symbol;
      
      // Get price if available in params, otherwise use default
      const price = params.price ? Number(params.price) : 1000;
      
      // Calculate total cost
      const totalCost = amount * price;
      
      // Execute buy action
      buyAsset(symbol, name, amount, price);
      
      // Force portfolio refresh if available
      if (refreshPortfolio) {
        refreshPortfolio();
      }
      
      // Prepare action details for confirmation message
      actionDetails = `- Moeda: ${name} (${symbol})\n- Quantidade: ${amount.toFixed(6)}\n- Preço unitário: ${price.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Valor total: ${totalCost.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Hora: ${formattedTime}`;
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos para compra";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
  }
  
  return {
    success,
    message: actionDetails,
    errorMessage: !success ? errorMessage : undefined
  };
}

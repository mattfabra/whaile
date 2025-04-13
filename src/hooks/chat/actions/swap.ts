
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

export function executeSwapAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  sellAsset: (symbol: string, amount: number, price: number) => void,
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void
): ActionExecutionResult {
  const { setMessages, formattedTime, refreshPortfolio } = context;
  let success = true;
  let errorMessage = "";
  let actionDetails = "";
  
  try {
    if (params.fromSymbol && params.fromAmount && params.toSymbol) {
      // Extract parameters
      const fromSymbol = params.fromSymbol;
      const fromAmount = Number(params.fromAmount);
      const toSymbol = params.toSymbol;
      
      // Get actual prices - for safer calculation
      // Try to fetch the actual prices from the global crypto prices service
      let fromPrice = 0;
      let toPrice = 0;
      
      // Use direct price fetch
      try {
        const prices = document.querySelectorAll('[data-crypto-price]');
        for (const element of prices) {
          const symbol = element.getAttribute('data-crypto-symbol');
          const price = element.getAttribute('data-crypto-price');
          
          if (symbol === fromSymbol && price) {
            fromPrice = Number(price);
          }
          if (symbol === toSymbol && price) {
            toPrice = Number(price);
          }
        }
      } catch (e) {
        console.error("Error fetching prices from DOM:", e);
      }
      
      // Fallback to params or default values
      if (fromPrice <= 0) {
        fromPrice = params.fromPrice ? Number(params.fromPrice) : 1000;
      }
      
      if (toPrice <= 0) {
        toPrice = params.toPrice ? Number(params.toPrice) : 100;
      }
      
      console.log(`Swap prices - ${fromSymbol}: $${fromPrice}, ${toSymbol}: $${toPrice}`);
      
      // First sell the source crypto
      sellAsset(fromSymbol, fromAmount, fromPrice);
      
      // Calculate equivalent value and amount to buy
      const valueToSwap = fromAmount * fromPrice;
      const toAmount = valueToSwap / toPrice;
      
      // Then buy the target crypto
      buyAsset(toSymbol, toSymbol, toAmount, toPrice);
      
      // Force portfolio refresh to update UI
      if (refreshPortfolio) {
        refreshPortfolio();
      }
      
      // Prepare action details for confirmation message
      actionDetails = `- De: ${fromAmount.toFixed(6)} ${fromSymbol} (${valueToSwap.toLocaleString('en-US', {style: 'currency', currency: 'USD'})})\n- Para: ${toAmount.toFixed(6)} ${toSymbol}\n- Taxa de câmbio: 1 ${fromSymbol} = ${(toPrice/fromPrice).toFixed(6)} ${toSymbol}\n- Hora: ${formattedTime}`;
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos para swap";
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

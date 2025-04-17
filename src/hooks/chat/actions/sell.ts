
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { clearChartCache } from "@/contexts/wallet/operations";

export function executeSellAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  sellAsset: (symbol: string, amount: number, price: number) => void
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
      
      // Try to get price from DOM first
      let price = 0;
      
      try {
        const priceElements = document.querySelectorAll('[data-crypto-price]');
        for (const element of priceElements) {
          const elSymbol = element.getAttribute('data-crypto-symbol');
          const elPrice = element.getAttribute('data-crypto-price');
          
          if (elSymbol === symbol && elPrice) {
            price = Number(elPrice);
            break;
          }
        }
      } catch (e) {
        console.error("Error fetching price from DOM:", e);
      }
      
      // Fallback to params or default
      if (price <= 0) {
        price = params.price ? Number(params.price) : 1000;
      }
      
      console.log(`Selling ${amount} ${symbol} at price $${price}`);
      
      // Calculate total value
      const totalValue = amount * price;
      
      // Execute sell action
      sellAsset(symbol, amount, price);
      
      // Clear chart cache to ensure portfolio is updated
      clearChartCache();
      
      // Force portfolio refresh to update UI
      if (refreshPortfolio) {
        console.log("Forcing portfolio refresh after sell");
        setTimeout(() => {
          refreshPortfolio();
        }, 100); // Small delay to ensure transaction processing completes
      }
      
      // Prepare action details for confirmation message
      actionDetails = `- Currency: ${symbol}\n- Amount sold: ${amount.toFixed(6)}\n- Unit price: ${price.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Total value: ${totalValue.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Time: ${formattedTime}`;
    } else {
      success = false;
      errorMessage = "Incomplete parameters";
    }
  } catch (e) {
    console.error("Sell action error:", e);
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transaction failed';
  }
  
  // Construct sell confirmation
  const sellConfirmation = success
    ? actionDetails
    : `❌ Action failed: ${errorMessage}`;
  
  setMessages(prev => [...prev, { role: "assistant", content: sellConfirmation }]);
  
  return {
    success,
    message: sellConfirmation,
    errorMessage: !success ? errorMessage : undefined
  };
}

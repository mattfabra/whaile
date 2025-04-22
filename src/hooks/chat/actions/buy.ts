
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { clearChartCache } from "@/contexts/wallet/operations";

export async function executeBuyAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void
): Promise<ActionExecutionResult> {
  const { setMessages, formattedTime, refreshPortfolio } = context;
  let success = true;
  let errorMessage = "";
  let actionDetails = "";
  
  try {
    console.log("== AI CHAT BUY EXECUTION START ==");
    console.log("Buy params:", params);
    
    if (params.symbol && params.amount) {
      // Extract parameters
      const symbol = params.symbol;
      const amount = Number(params.amount);
      const name = params.name || symbol;
      
      // Get price if available in params, otherwise use default or fetch from DOM
      let price = 0;
      
      // Try to get price from DOM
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
      
      console.log(`Buying ${amount} ${symbol} at price $${price}`);
      
      // Calculate total cost
      const totalCost = amount * price;
      
      // Execute buy action
      buyAsset(symbol, name, amount, price);
      console.log(`Successfully bought ${amount} ${symbol}`);
      
      // Clear chart cache to ensure portfolio is updated
      await clearChartCache();
      console.log("Chart cache cleared after AI chat buy");
      
      // Force portfolio refresh to update UI
      if (refreshPortfolio) {
        console.log("Forcing portfolio refresh after buy");
        setTimeout(() => {
          refreshPortfolio(); 
        }, 100);
      }
      
      // Prepare action details for confirmation message
      actionDetails = `- Currency: ${name} (${symbol})\n- Amount: ${amount.toFixed(6)}\n- Unit price: ${price.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Total value: ${totalCost.toLocaleString('en-US', {style: 'currency', currency: 'USD'})}\n- Time: ${formattedTime}`;
      
      console.log("== AI CHAT BUY EXECUTION COMPLETE ==");
    } else {
      success = false;
      errorMessage = "Incomplete parameters for purchase";
    }
  } catch (e) {
    console.error("Buy action error:", e);
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transaction failed';
  }
  
  return {
    success,
    message: actionDetails,
    errorMessage: !success ? errorMessage : undefined
  };
}

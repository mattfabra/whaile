
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { clearChartCache } from "@/contexts/wallet/operations";

export async function executeSwapAction(
  params: Record<string, string>,
  context: ActionExecutionContext,
  sellAsset: (symbol: string, amount: number, price: number) => boolean,
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void
): Promise<ActionExecutionResult> {
  const { setMessages, formattedTime, refreshPortfolio } = context;
  let success = true;
  let errorMessage = "";
  let actionDetails = "";
  
  try {
    console.log("== AI CHAT SWAP EXECUTION START ==");
    console.log("Swap params:", params);
    
    if (params.fromSymbol && params.fromAmount && params.toSymbol) {
      // Extract parameters
      const fromSymbol = params.fromSymbol;
      const fromAmount = Number(params.fromAmount);
      const toSymbol = params.toSymbol;
      
      // Get actual prices - for safer calculation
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
      
      // First sell the source crypto and check success
      const sellSuccess = sellAsset(fromSymbol, fromAmount, fromPrice);
      
      if (!sellSuccess) {
        console.error(`Failed to sell ${fromAmount} ${fromSymbol}`);
        return {
          success: false,
          message: `Failed to sell ${fromAmount} ${fromSymbol}`,
          errorMessage: `Failed to sell ${fromAmount} ${fromSymbol}`
        };
      }
      
      console.log(`Successfully sold ${fromAmount} ${fromSymbol}`);
      
      // Calculate equivalent value and amount to buy
      const valueToSwap = fromAmount * fromPrice;
      const toAmount = valueToSwap / toPrice;
      
      // Determine target crypto name from params or use symbol as fallback
      const toName = params.toName || toSymbol;
      
      // Then buy the target crypto
      buyAsset(toSymbol, toName, toAmount, toPrice);
      console.log(`Successfully bought ${toAmount} ${toSymbol}`);
      
      // Force portfolio refresh to update UI
      if (refreshPortfolio) {
        console.log("Forcing portfolio refresh after swap");
        setTimeout(() => {
          refreshPortfolio();
        }, 100);
      }
      
      // Clear chart cache to ensure portfolio is updated
      await clearChartCache();
      console.log("Chart cache cleared after AI chat swap");
      
      // Prepare action details for confirmation message
      actionDetails = `- From: ${fromAmount.toFixed(6)} ${fromSymbol} (${valueToSwap.toLocaleString('en-US', {style: 'currency', currency: 'USD'})})\n- To: ${toAmount.toFixed(6)} ${toSymbol}\n- Exchange rate: 1 ${fromSymbol} = ${(toPrice/fromPrice).toFixed(6)} ${toSymbol}\n- Time: ${formattedTime}`;
      
      console.log("== AI CHAT SWAP EXECUTION COMPLETE ==");
    } else {
      success = false;
      errorMessage = "Incomplete parameters for swap";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transaction failed';
    console.error("Swap action error:", e);
  }
  
  return {
    success,
    message: actionDetails,
    errorMessage: !success ? errorMessage : undefined
  };
}

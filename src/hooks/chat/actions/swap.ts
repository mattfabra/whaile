
import { ActionExecutionContext, ActionExecutionResult } from "./types";
import { clearChartCache } from "@/contexts/wallet/operations";

// Helper for Brazilian number formatting
const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
};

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
      
      // Try to get prices from DOM first for more accuracy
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
      
      // Format values to avoid floating point issues
      const formattedFromAmount = parseFloat(fromAmount.toFixed(8));
      const formattedFromPrice = parseFloat(fromPrice.toFixed(8));
      const formattedToPrice = parseFloat(toPrice.toFixed(8));
      
      // Calculate USD value of source asset
      const usdValue = parseFloat((formattedFromAmount * formattedFromPrice).toFixed(8));
      console.log(`USD value of swap: ${formattedFromAmount} ${fromSymbol} = $${usdValue}`);
      
      // First sell the source crypto and check success
      const sellSuccess = sellAsset(fromSymbol, formattedFromAmount, formattedFromPrice);
      
      if (!sellSuccess) {
        console.error(`Failed to sell ${formattedFromAmount} ${fromSymbol}`);
        return {
          success: false,
          message: `Falha ao vender ${formattedFromAmount} ${fromSymbol}`,
          errorMessage: `Falha ao vender ${formattedFromAmount} ${fromSymbol}`
        };
      }
      
      console.log(`Successfully sold ${formattedFromAmount} ${fromSymbol}`);
      
      // Calculate target amount from USD value
      const toAmount = parseFloat((usdValue / formattedToPrice).toFixed(8));
      console.log(`Calculated target amount: $${usdValue} / $${formattedToPrice} = ${toAmount} ${toSymbol}`);
      
      // Determine target crypto name from params or use symbol as fallback
      const toName = params.toName || toSymbol;
      
      // Then buy the target crypto
      buyAsset(toSymbol, toName, toAmount, formattedToPrice);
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
      
      // Format values for display using Brazilian number format
      const formattedUsdValue = formatBrazilianCurrency(usdValue);
      const formattedFromAmountDisplay = fromAmount.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6
      });
      const formattedToAmountDisplay = toAmount.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6
      });
      const exchangeRate = (formattedToPrice/formattedFromPrice).toLocaleString('pt-BR', {
        minimumFractionDigits: 6,
        maximumFractionDigits: 6
      });
      
      // Prepare action details for confirmation message
      actionDetails = `- De: ${formattedFromAmountDisplay} ${fromSymbol} (${formattedUsdValue})\n- Para: ${formattedToAmountDisplay} ${toSymbol}\n- Taxa de câmbio: 1 ${fromSymbol} = ${exchangeRate} ${toSymbol}\n- Horário: ${formattedTime}`;
      
      console.log("== AI CHAT SWAP EXECUTION COMPLETE ==");
    } else {
      success = false;
      errorMessage = "Parâmetros incompletos para swap";
    }
  } catch (e) {
    success = false;
    errorMessage = e instanceof Error ? e.message : 'Transação falhou';
    console.error("Swap action error:", e);
  }
  
  return {
    success,
    message: actionDetails,
    errorMessage: !success ? errorMessage : undefined
  };
}

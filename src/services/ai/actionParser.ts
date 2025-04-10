
import { ActionParams } from "./types";

// Parse action tags from AI responses
export function parseActionFromResponse(response: string): ActionParams {
  // Only match explicit action tags with the exact format [ACTION:ACTION_TYPE]
  const actionRegex = /\[ACTION:([A-Z_]+)\]\s+(.*?)(?=\[ACTION:|$)/s;
  const match = response.match(actionRegex);
  
  if (!match) {
    return { actionType: null, params: {} };
  }
  
  const actionType = match[1]; // BUY, SELL, etc.
  const paramsString = match[2].trim();
  
  // Parse parameters - only match explicit key=value pairs
  const params: Record<string, string> = {};
  const paramMatches = paramsString.matchAll(/(\w+)=([^\s]+)/g);
  
  for (const paramMatch of paramMatches) {
    params[paramMatch[1]] = paramMatch[2];
  }
  
  // Validate that we have essential parameters for each action type
  const isValid = validateActionParams(actionType, params);
  if (!isValid) {
    return { actionType: null, params: {} };
  }
  
  // Add equivalentValue based on action type
  enrichActionParams(actionType, params);
  
  return { actionType, params };
}

// Function to validate that action has required parameters
function validateActionParams(actionType: string, params: Record<string, string>): boolean {
  switch (actionType) {
    case "BUY":
      return !!params.symbol && (!!params.amount || !!params.usingAmount);
    case "SELL":
      return !!params.symbol && (!!params.amount || params.amount === 'all');
    case "SWAP":
      return !!params.fromSymbol && !!params.fromAmount && !!params.toSymbol;
    case "STAKE":
      return !!params.symbol && !!params.amount;
    case "LEND":
      return !!params.symbol && !!params.amount;
    case "BORROW":
      return !!params.symbol && !!params.amount && !!params.collateralSymbol && !!params.collateralAmount;
    case "WITHDRAW_STAKE":
      return !!params.symbol && !!params.amount;
    case "WITHDRAW_LENDING":
      return !!params.symbol && !!params.amount;
    case "REPAY_BORROWING":
      return !!params.symbol && !!params.amount;
    case "TRANSFER":
      return !!params.symbol && !!params.amount && !!params.toAddress && !!params.network;
    case "SHOW_PORTFOLIO":
      return true; // No parameters needed
    case "CHECK_BALANCE":
      return !!params.symbol;
    case "ACTIVATE_INSURANCE":
      return !!params.type;
    case "POST_COMMUNITY":
      return !!params.content;
    default:
      return false;
  }
}

// Function to enrich action params with additional data
function enrichActionParams(actionType: string, params: Record<string, string>): void {
  // Mock price data for demonstration - in production this would come from a price service
  const mockPrices: Record<string, number> = {
    'BTC': 68000,
    'ETH': 3500,
    'SOL': 150,
    'AVAX': 35,
    'ADA': 0.5,
    'MATIC': 0.8,
    'USDT': 1,
    'DAI': 1
  };

  // Calculate equivalent value based on action type
  switch (actionType) {
    case "BUY":
      if (params.symbol && params.amount) {
        const tokenPrice = mockPrices[params.symbol] || 0;
        params.equivalentValue = (parseFloat(params.amount) * tokenPrice).toString();
        params.paymentCurrency = params.usingSymbol || 'USDT';
      } else if (params.symbol && params.usingAmount && params.usingSymbol) {
        const tokenPrice = mockPrices[params.symbol] || 0;
        const paymentPrice = mockPrices[params.usingSymbol] || 0;
        if (tokenPrice > 0) {
          const amount = (parseFloat(params.usingAmount) * paymentPrice / tokenPrice).toString();
          params.amount = amount;
          params.equivalentValue = params.usingAmount;
          params.paymentCurrency = params.usingSymbol;
        }
      }
      break;
    case "SELL":
      if (params.symbol && params.amount && params.amount !== 'all') {
        const tokenPrice = mockPrices[params.symbol] || 0;
        params.equivalentValue = (parseFloat(params.amount) * tokenPrice).toString();
        params.paymentCurrency = 'USDT';
      }
      break;
    case "SWAP":
      if (params.fromSymbol && params.fromAmount && params.toSymbol) {
        const fromPrice = mockPrices[params.fromSymbol] || 0;
        const toPrice = mockPrices[params.toSymbol] || 0;
        if (toPrice > 0) {
          const equivalentAmount = (parseFloat(params.fromAmount) * fromPrice / toPrice).toString();
          params.toAmount = equivalentAmount;
          params.equivalentValue = (parseFloat(params.fromAmount) * fromPrice).toString();
          params.paymentCurrency = params.fromSymbol;
        }
      }
      break;
    case "STAKE":
    case "LEND":
    case "WITHDRAW_STAKE":
    case "WITHDRAW_LENDING":
    case "REPAY_BORROWING":
      if (params.symbol && params.amount) {
        const tokenPrice = mockPrices[params.symbol] || 0;
        params.equivalentValue = (parseFloat(params.amount) * tokenPrice).toString();
        params.paymentCurrency = params.symbol;
      }
      break;
    case "TRANSFER":
      if (params.symbol && params.amount) {
        const tokenPrice = mockPrices[params.symbol] || 0;
        params.equivalentValue = (parseFloat(params.amount) * tokenPrice).toString();
        params.paymentCurrency = params.symbol;
      }
      break;
    case "BORROW":
      if (params.symbol && params.amount) {
        const tokenPrice = mockPrices[params.symbol] || 0;
        params.equivalentValue = (parseFloat(params.amount) * tokenPrice).toString();
        params.paymentCurrency = params.collateralSymbol;
      }
      break;
  }
}

// Function to strip action tags for display
export function stripActionTags(response: string): string {
  // Remove the action tags and their parameters completely
  return response.replace(/\[ACTION:[A-Z_]+\]\s+.*?(?=\[ACTION:|$)/gs, '').trim();
}

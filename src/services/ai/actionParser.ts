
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

// Function to strip action tags for display
export function stripActionTags(response: string): string {
  // Remove the action tags and their parameters completely
  return response.replace(/\[ACTION:[A-Z_]+\]\s+.*?(?=\[ACTION:|$)/gs, '').trim();
}

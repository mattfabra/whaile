
import { ActionParams } from "./types";

/**
 * Extracts action tags from AI responses
 * Format: [ACTION:TYPE] param1=value1 param2=value2
 */
export const parseActionFromResponse = (response: string): ActionParams | null => {
  const actionMatch = response.match(/\[ACTION:([^\]]+)\](.*?)($|\[ACTION:)/);
  
  if (!actionMatch) return null;
  
  const actionType = actionMatch[1];
  const actionParamsStr = actionMatch[2].trim();
  
  // Parse params from key=value pairs
  const params: Record<string, string> = {};
  actionParamsStr.split(/\s+/).forEach(pair => {
    const [key, value] = pair.split('=');
    if (key && value) {
      params[key] = value;
    }
  });
  
  return {
    actionType,
    params
  };
};

/**
 * Remove action tags from display text
 */
export const stripActionTags = (text: string): string => {
  // Replace action tags with empty string
  return text.replace(/\[ACTION:[^\]]+\].*?($|\[ACTION:)/g, '').trim();
};

/**
 * Check if an action request is complete (has all required parameters)
 */
export const isActionComplete = (actionType: string, params: Record<string, string>): boolean => {
  switch (actionType) {
    case "BUY":
      return !!(params.symbol && (params.amount || params.usingAmount));
    case "SELL":
      return !!(params.symbol && (params.amount || params.amount === "all"));
    case "SWAP":
      return !!(params.fromSymbol && params.fromAmount && params.toSymbol);
    case "STAKE":
      return !!(params.symbol && params.amount);
    case "LEND":
      return !!(params.symbol && params.amount);
    case "BORROW":
      return !!(params.symbol && params.amount && params.collateralSymbol && params.collateralAmount);
    case "WITHDRAW_STAKE":
      return !!(params.symbol && params.amount);
    case "WITHDRAW_LENDING":
      return !!(params.symbol && params.amount);
    case "REPAY_BORROWING":
      return !!(params.symbol && params.amount);
    case "TRANSFER":
      return !!(params.symbol && params.amount && params.toAddress && params.network);
    default:
      return true;
  }
};

/**
 * Get missing parameters for an incomplete action
 */
export const getMissingParameters = (actionType: string, params: Record<string, string>): string[] => {
  const missing: string[] = [];
  
  switch (actionType) {
    case "BUY":
      if (!params.symbol) missing.push("symbol");
      if (!params.amount && !params.usingAmount) missing.push("amount");
      break;
    case "SELL":
      if (!params.symbol) missing.push("symbol");
      if (!params.amount && params.amount !== "all") missing.push("amount");
      break;
    case "SWAP":
      if (!params.fromSymbol) missing.push("fromSymbol");
      if (!params.fromAmount) missing.push("fromAmount");
      if (!params.toSymbol) missing.push("toSymbol");
      break;
    case "STAKE":
    case "LEND":
    case "WITHDRAW_STAKE":
    case "WITHDRAW_LENDING":
    case "REPAY_BORROWING":
      if (!params.symbol) missing.push("symbol");
      if (!params.amount) missing.push("amount");
      break;
    case "BORROW":
      if (!params.symbol) missing.push("symbol");
      if (!params.amount) missing.push("amount");
      if (!params.collateralSymbol) missing.push("collateralSymbol");
      if (!params.collateralAmount) missing.push("collateralAmount");
      break;
    case "TRANSFER":
      if (!params.symbol) missing.push("symbol");
      if (!params.amount) missing.push("amount");
      if (!params.toAddress) missing.push("toAddress");
      if (!params.network) missing.push("network");
      break;
  }
  
  return missing;
};

/**
 * Format friendly question to ask for missing parameters
 */
export const formatMissingParamsQuestion = (actionType: string, missingParams: string[]): string => {
  if (missingParams.length === 0) return "";
  
  switch (actionType) {
    case "BUY":
      if (missingParams.includes("symbol")) {
        return "Qual criptomoeda você deseja comprar?";
      }
      if (missingParams.includes("amount")) {
        return "Quanto você deseja comprar? Pode informar um valor em USDT ou uma quantidade específica.";
      }
      break;
    case "SELL":
      if (missingParams.includes("symbol")) {
        return "Qual criptomoeda você deseja vender?";
      }
      if (missingParams.includes("amount")) {
        return "Quanto você deseja vender? Você pode digitar 'tudo' para vender toda sua posição.";
      }
      break;
    case "SWAP":
      if (missingParams.includes("fromSymbol")) {
        return "Qual criptomoeda você deseja trocar?";
      }
      if (missingParams.includes("fromAmount")) {
        return "Qual quantidade você deseja trocar?";
      }
      if (missingParams.includes("toSymbol")) {
        return "Por qual criptomoeda você deseja trocar?";
      }
      break;
    case "STAKE":
      if (missingParams.includes("symbol")) {
        return "Qual criptomoeda você deseja fazer staking?";
      }
      if (missingParams.includes("amount")) {
        return "Qual quantidade você deseja colocar em staking?";
      }
      break;
    // ... similar patterns for other action types
    default:
      return "Poderia fornecer mais detalhes sobre o que deseja fazer?";
  }
  
  return "Poderia fornecer mais informações para completar sua solicitação?";
};


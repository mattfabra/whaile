
import { ActionParams } from "./types";

// Parse action tags from AI responses
export function parseActionFromResponse(response: string): ActionParams {
  const actionRegex = /\[ACTION:([A-Z_]+)\]\s+(.*?)(?=\[ACTION:|$)/s;
  const match = response.match(actionRegex);
  
  if (!match) {
    return { actionType: null, params: {} };
  }
  
  const actionType = match[1]; // BUY, SELL, etc.
  const paramsString = match[2].trim();
  
  // Parse parameters
  const params: Record<string, string> = {};
  const paramMatches = paramsString.matchAll(/(\w+)=([^\s]+)/g);
  
  for (const paramMatch of paramMatches) {
    params[paramMatch[1]] = paramMatch[2];
  }
  
  return { actionType, params };
}

// Function to strip action tags for display
export function stripActionTags(response: string): string {
  return response.replace(/\[ACTION:[A-Z_]+\]\s+.*?(?=\[ACTION:|$)/gs, '').trim();
}

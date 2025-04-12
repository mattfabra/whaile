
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

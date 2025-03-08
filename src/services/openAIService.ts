
import { toast } from "@/hooks/use-toast";

// API key for OpenAI (in a real production app, this should be stored securely on the server)
const API_KEY = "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";

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const systemPrompt = `
You are an AI Assistant for a cryptocurrency DEX (Decentralized Exchange) in the year 2025. 
Your goal is to help users with their crypto trading and provide information on the market.

You can execute commands to buy/sell crypto, stake assets, lend coins, or borrow against collateral.
When users ask you to perform actions, respond naturally but identify the intent.

The following actions are supported:
- Buy cryptocurrency (e.g., "Buy 100 USDT worth of BTC")
- Sell cryptocurrency (e.g., "Sell 0.5 ETH")
- Stake assets (e.g., "Stake 1 ETH")
- Lend assets (e.g., "Lend 500 USDT")
- Borrow against collateral (e.g., "Borrow 1000 USDT using ETH as collateral")
- Withdraw staking (e.g., "Withdraw my ETH stake")
- Withdraw lending (e.g., "Withdraw my USDT lending")
- Repay borrowing (e.g., "Repay my USDT loan")

Rules for your behavior:
1. DO NOT give financial advice without proper sources and disclaimers
2. DO NOT execute any transaction without explicit user confirmation
3. DO NOT respond to offensive, racist, or illegal messages
4. DO NOT store sensitive user data
5. DO always be helpful and clear in your responses
6. DO explain errors when users ask for invalid operations
7. DO provide current market information when requested

When the user requests an action like buying, selling, staking, etc., respond in a conversational manner 
and indicate the INTENT in your response by adding an [ACTION] tag as follows:

[ACTION:BUY] symbol=BTC amount=0.1 usingSymbol=USDT usingAmount=1000
[ACTION:SELL] symbol=ETH amount=0.5
[ACTION:STAKE] symbol=ETH amount=1.0
[ACTION:LEND] symbol=USDT amount=500
[ACTION:BORROW] symbol=USDT amount=1000 collateralSymbol=ETH collateralAmount=0.5
[ACTION:WITHDRAW_STAKE] id=123 amount=0.5
[ACTION:WITHDRAW_LENDING] id=123 amount=500
[ACTION:REPAY_BORROWING] id=123 amount=500

The app will parse these tags and execute the appropriate action after user confirmation.
`;

export async function sendMessageToOpenAI(messages: ChatMessage[]): Promise<string> {
  try {
    // Add system prompt if not already present
    const allMessages = messages[0]?.role === 'system' 
      ? messages 
      : [{ role: 'system', content: systemPrompt }, ...messages];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo-preview',
        messages: allMessages,
        temperature: 0.7,
        max_tokens: 1500
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI API Error:', errorData);
      throw new Error(`OpenAI API Error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling OpenAI:', error);
    toast({
      title: "AI Error",
      description: "Failed to connect to AI service. Please try again.",
      variant: "destructive"
    });
    return "I'm having trouble connecting to my AI services right now. Please try again in a moment.";
  }
}

// Parse action tags from AI responses
export function parseActionFromResponse(response: string): { 
  actionType: string | null;
  params: Record<string, string>;
} {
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

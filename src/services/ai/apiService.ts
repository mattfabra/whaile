
import { toast } from "@/hooks/use-toast";
import { ChatMessage } from "./types";
import { API_KEY, SYSTEM_PROMPT } from "./config";
import { sendMessageToHuggingFace } from "./huggingfaceService";

export async function sendMessageToAI(messages: ChatMessage[]): Promise<string> {
  try {
    // Try OpenAI as primary method
    return await sendMessageToOpenAI(messages);
  } catch (error) {
    console.error('Error sending message to OpenAI:', error);
    // Fallback to Hugging Face if OpenAI fails
    try {
      return await sendMessageToHuggingFace(messages);
    } catch (hfError) {
      console.error('Error sending message to Hugging Face:', hfError);
      throw error; // Re-throw the original error
    }
  }
}

export async function sendMessageToOpenAI(messages: ChatMessage[]): Promise<string> {
  try {
    // Add system prompt if not already present
    const allMessages = messages[0]?.role === 'system' 
      ? messages 
      : [{ role: 'system', content: SYSTEM_PROMPT }, ...messages];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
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
    throw error; // Re-throw the error for fallback
  }
}


import { toast } from "@/hooks/use-toast";
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    // Add system prompt if not already present
    const allMessages = messages[0]?.role === 'system' 
      ? messages 
      : [{ role: 'system', content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Format messages for the Hugging Face API
    const formattedMessages = allMessages.map(msg => ({
      role: msg.role === 'assistant' ? 'assistant' : msg.role === 'system' ? 'system' : 'user',
      content: msg.content
    }));

    // Prepare the conversation payload
    const payload = {
      inputs: {
        messages: formattedMessages
      },
      parameters: {
        max_new_tokens: 1024,
        temperature: 0.7,
        top_p: 0.95,
        do_sample: true
      }
    };

    // Call the Hugging Face Inference API
    const response = await fetch(`https://api-inference.huggingface.co/models/${HF_MODEL_ID}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HF_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Hugging Face API Error:', errorData);
      throw new Error(`Hugging Face API Error: ${errorData.error || 'Unknown error'}`);
    }

    const data = await response.json();
    
    // Extract the assistant's response
    if (data && data.generated_text) {
      return data.generated_text;
    } else if (data && Array.isArray(data) && data[0] && data[0].generated_text) {
      return data[0].generated_text;
    } else {
      console.error('Unexpected response format:', data);
      return "I'm sorry, I received an unexpected response format. Please try again.";
    }
  } catch (error) {
    console.error('Error calling Hugging Face API:', error);
    toast({
      title: "AI Error",
      description: "Failed to connect to AI service. Please try again.",
      variant: "destructive"
    });
    return "I'm having trouble connecting to my AI services right now. Please try again in a moment.";
  }
}

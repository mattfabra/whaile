
import { toast } from "@/hooks/use-toast";
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    // Add system prompt if not already present
    const allMessages = messages[0]?.role === 'system' 
      ? messages 
      : [{ role: 'system', content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Format the prompt for Mistral model which expects a text string, not a messages object
    let formattedPrompt = "";
    
    // Add system message but don't include it in the visible conversation
    const systemMessage = allMessages.find(msg => msg.role === 'system');
    if (systemMessage) {
      formattedPrompt += `<s>[INST] ${systemMessage.content} [/INST]</s>\n\n`;
    }
    
    // Add the conversation history (excluding system message)
    for (const msg of allMessages) {
      if (msg.role === 'user') {
        formattedPrompt += `<s>[INST] ${msg.content} [/INST]</s>\n\n`;
      } else if (msg.role === 'assistant') {
        formattedPrompt += `${msg.content}\n\n`;
      }
    }

    // Call the Hugging Face Inference API with the proper format
    const response = await fetch(`https://api-inference.huggingface.co/models/${HF_MODEL_ID}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HF_API_KEY}`
      },
      body: JSON.stringify({ 
        inputs: formattedPrompt,
        parameters: {
          max_new_tokens: 1024,
          temperature: 0.7,
          top_p: 0.95,
          do_sample: true
        }
      })
    });

    // First check if there was an error response
    if (!response.ok) {
      let errorText;
      try {
        const errorData = await response.json();
        console.error('Hugging Face API Error:', errorData);
        errorText = errorData.error || 'Unknown error';
      } catch (e) {
        // If we can't parse the error as JSON, get it as text
        errorText = await response.text();
        console.error('Hugging Face API Error (text):', errorText);
      }
      throw new Error(`Hugging Face API Error: ${errorText}`);
    }

    // Parse the successful response
    const data = await response.json();
    
    // Extract the generated text and clean up any formatting artifacts
    let generatedText = "";
    if (typeof data === 'string') {
      generatedText = data;
    } else if (data && data.generated_text) {
      generatedText = data.generated_text;
    } else if (Array.isArray(data) && data[0] && data[0].generated_text) {
      generatedText = data[0].generated_text;
    } else {
      console.error('Unexpected response format:', data);
      return "I'm sorry, I received an unexpected response format. Please try again.";
    }

    // Clean up the response by removing any system prompt or formatting artifacts
    generatedText = generatedText
      .replace(/<s>\[INST\].*?\[\/INST\]<\/s>/gs, '') // Remove any instruction tags
      .replace(HF_SYSTEM_PROMPT, '') // Remove system prompt if present
      .replace(/^System:.*?$/gm, '') // Remove any System: prefixes
      .replace(/You are an AI Assistant.*?2025\./gs, '') // Remove the beginning of the system prompt
      .replace(/The following actions are supported:.*?REPAY_BORROWING\]/gs, '') // Remove action descriptions
      .replace(/Rules for your behavior:.*?requested/gs, '') // Remove rules section
      .trim();
    
    return generatedText;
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

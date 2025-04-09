
import { toast } from "@/hooks/use-toast";
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    // Add system prompt if not already present
    const allMessages = messages[0]?.role === 'system' 
      ? messages 
      : [{ role: 'system', content: HF_SYSTEM_PROMPT }, ...messages];
    
    // Format the prompt for Mistral model
    let formattedPrompt = "";
    
    // Add system message
    const systemMessage = allMessages.find(msg => msg.role === 'system');
    if (systemMessage) {
      formattedPrompt += `<s>[INST] ${systemMessage.content} [/INST]</s>\n\n`;
    }
    
    // Add the conversation history (excluding system message)
    const userMessages = allMessages.filter(msg => msg.role !== 'system');
    for (let i = 0; i < userMessages.length; i++) {
      const msg = userMessages[i];
      
      if (msg.role === 'user') {
        formattedPrompt += `<s>[INST] ${msg.content} [/INST]</s>\n\n`;
      } else if (msg.role === 'assistant') {
        formattedPrompt += `${msg.content}\n\n`;
      }
    }

    // Call the Hugging Face Inference API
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

    // Check for errors
    if (!response.ok) {
      let errorText;
      try {
        const errorData = await response.json();
        console.error('Hugging Face API Error:', errorData);
        errorText = errorData.error || 'Unknown error';
      } catch (e) {
        errorText = await response.text();
        console.error('Hugging Face API Error (text):', errorText);
      }
      throw new Error(`Hugging Face API Error: ${errorText}`);
    }

    // Parse the successful response
    const data = await response.json();
    
    // Extract the generated text
    let generatedText = "";
    if (typeof data === 'string') {
      generatedText = data;
    } else if (data && data.generated_text) {
      generatedText = data.generated_text;
    } else if (Array.isArray(data) && data[0] && data[0].generated_text) {
      generatedText = data[0].generated_text;
    } else {
      console.error('Unexpected response format:', data);
      return "Desculpe, recebi um formato de resposta inesperado. Por favor, tente novamente.";
    }

    // Clean up the response
    generatedText = generatedText
      .replace(/<s>\[INST\].*?\[\/INST\]<\/s>/gs, '') // Remove instruction tags
      .replace(/^System:.*?$/gm, '') // Remove System: prefixes
      .replace(/The following actions are supported:.*?REPAY_BORROWING\]/gs, '') // Remove action descriptions
      .replace(/Rules for your behavior:.*?requested/gs, '') // Remove rules section
      .trim();
    
    return generatedText;
  } catch (error) {
    console.error('Error calling Hugging Face API:', error);
    toast({
      title: "AI Error",
      description: "Falha ao conectar ao serviço de IA. Por favor, tente novamente.",
      variant: "destructive"
    });
    throw error;
  }
}

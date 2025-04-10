
import { ChatMessage } from "./types";
import { HF_API_KEY, HF_MODEL_ID, HF_SYSTEM_PROMPT } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  try {
    console.log("Sending to Hugging Face API with model:", HF_MODEL_ID);
    
    // Prepare messages by adding system prompt as the first message
    const formattedMessages = [
      { role: "system", content: HF_SYSTEM_PROMPT },
      ...messages
    ];
    
    // For now, return a simple response
    // In a real implementation, this would connect to the Hugging Face API
    return "Olá! Sou o Alfred, seu assistente na plataforma. Como posso ajudar hoje?";
    
  } catch (error) {
    console.error("Error in Hugging Face service:", error);
    throw error;
  }
}

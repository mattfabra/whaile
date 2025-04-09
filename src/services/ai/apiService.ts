
import { toast } from "@/hooks/use-toast";
import { ChatMessage } from "./types";
import { sendMessageToHuggingFace } from "./huggingfaceService";

export async function sendMessageToAI(messages: ChatMessage[]): Promise<string> {
  try {
    // Only use Hugging Face for AI processing
    return await sendMessageToHuggingFace(messages);
  } catch (error) {
    console.error('Error sending message to Hugging Face:', error);
    toast({
      title: "AI Error",
      description: "Failed to connect to AI service. Please try again.",
      variant: "destructive"
    });
    throw error;
  }
}

// Export the Hugging Face service directly
export const sendMessageToOpenAI = sendMessageToHuggingFace;

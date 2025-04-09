
import { ChatMessage } from "./types";
import { HF_MODEL_ID } from "./huggingface-config";

export async function sendMessageToHuggingFace(messages: ChatMessage[]): Promise<string> {
  // This is a placeholder - actual implementation will be rebuilt
  console.log("Hugging Face service called with model:", HF_MODEL_ID);
  console.log("Messages:", messages);
  
  return "Resposta placeholder do serviço Hugging Face. O Alfred AI está sendo reconstruído.";
}

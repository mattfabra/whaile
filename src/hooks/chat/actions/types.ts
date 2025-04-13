
import { ChatMessage } from "@/services/ai";

export interface ActionExecutionResult {
  success: boolean;
  message: string;
  errorMessage?: string;
}

export interface ActionExecutionContext {
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  toast: any;
  formattedTime: string;
  refreshPortfolio?: () => void;
}

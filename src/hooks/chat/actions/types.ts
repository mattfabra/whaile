
import { ChatMessage } from "@/services/ai";

export interface ActionExecutionResult {
  success: boolean;
  message: string;
  errorMessage?: string;
  data?: any; // Add optional data property for additional result information
}

export interface ActionExecutionContext {
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  toast: any;
  formattedTime: string;
  refreshPortfolio?: () => void;
}


// Tipos para as mensagens do chat
export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

// Tipos para ações que requerem confirmação
export interface PendingActionParams {
  actionType: string | null;
  params: Record<string, string>;
}

// Export the ActionParams interface
export interface ActionParams {
  actionType: string | null;
  params: Record<string, string>;
}

// Add this alias for backward compatibility if needed
export type PendingAction = ActionParams;

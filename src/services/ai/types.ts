
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ActionParams {
  actionType: string | null;
  params: Record<string, string>;
}

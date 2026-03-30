import { supabase } from "@/integrations/supabase/client";
import type { AlfredIntent } from "@/types/alfredIntents";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface AlfredResponse {
  reply?: string;
  error?: string;
}

// ── Timeout helper ──
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout: ${label} excedeu ${ms / 1000}s`)), ms)
    ),
  ]);
}

const LLM_TIMEOUT = 30_000;

// ── Intent Engine: call LLM in intent mode with tool calling ──
export async function queryIntentEngine(
  messages: ChatMessage[],
  walletAddress?: string,
  userProfile?: { userName?: string; userLevel?: string; memberSince?: string },
  sessionId?: string
): Promise<{ intent?: AlfredIntent; error?: string }> {
  try {
    const invokePromise = supabase.functions.invoke("alfred-chat", {
      body: { messages, walletAddress, userProfile, sessionId, mode: "intent" },
    });
    const { data, error } = await withTimeout(invokePromise, LLM_TIMEOUT, "Intent Engine");
    if (error) return { error: error.message };
    if (data?.intent) return { intent: data.intent as AlfredIntent };
    if (data && typeof data === "object" && "intent" in data && typeof data.intent === "string") {
      return { intent: data as AlfredIntent };
    }
    return { error: data?.error || "Falha ao obter intent" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ── Legacy: single message query (backward compatible) ──
export async function queryAlfred(
  userMessage: string,
  walletAddress?: string,
  userProfile?: { userName?: string; userLevel?: string; memberSince?: string }
): Promise<AlfredResponse> {
  try {
    const { data, error } = await supabase.functions.invoke("alfred-chat", {
      body: { userMessage, walletAddress, userProfile },
    });
    if (error) return { error: error.message };
    if (data?.reply) return { reply: data.reply };
    return { error: data?.error || "Falha ao obter resposta" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ── Query with full conversation history ──
export async function queryAlfredWithHistory(
  messages: ChatMessage[],
  walletAddress?: string,
  userProfile?: { userName?: string; userLevel?: string; memberSince?: string },
  sessionId?: string
): Promise<AlfredResponse> {
  try {
    const { data, error } = await supabase.functions.invoke("alfred-chat", {
      body: { messages, walletAddress, userProfile, sessionId },
    });
    if (error) return { error: error.message };
    if (data?.reply) return { reply: data.reply };
    return { error: data?.error || "Falha ao obter resposta" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// ── Streaming query with SSE ──
export async function streamAlfred(
  params: {
    userMessage?: string;
    messages?: ChatMessage[];
    walletAddress?: string;
    userProfile?: { userName?: string; userLevel?: string; memberSince?: string };
    sessionId?: string;
  },
  onToken: (token: string, fullText: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: string) => void
): Promise<void> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://ugbpfywxmeiiouwjoowz.supabase.co";
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc";

    const url = `${supabaseUrl}/functions/v1/alfred-chat`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: anonKey,
    };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...params, stream: true }),
    });

    if (!response.ok) {
      const errData = await response.json();
      onError(errData?.error || "Falha na conexão streaming");
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) { onError("Stream não disponível"); return; }

    const decoder = new TextDecoder();
    let fullText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n")) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") { onComplete(fullText); return; }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) { onError(parsed.error); return; }
            if (parsed.token) {
              fullText = parsed.fullText || fullText + parsed.token;
              onToken(parsed.token, fullText);
            }
          } catch { /* skip */ }
        }
      }
    }

    if (fullText) onComplete(fullText);
  } catch (e) {
    onError((e as Error).message);
  }
}

// ── Session management ──
export async function createSession(): Promise<string | null> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return null;
    const { data, error } = await supabase
      .from("conversation_sessions")
      .insert({ user_id: userData.user.id })
      .select("id")
      .single();
    if (error) { console.error("Session creation error:", error); return null; }
    return data?.id || null;
  } catch { return null; }
}

export async function loadSessionMessages(sessionId: string): Promise<ChatMessage[]> {
  try {
    const { data, error } = await supabase
      .from("conversation_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(20);
    if (error || !data) return [];
    return data as ChatMessage[];
  } catch { return []; }
}

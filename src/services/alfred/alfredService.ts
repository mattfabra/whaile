import { supabase } from "@/integrations/supabase/client";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ── Stream Alfred via SSE ──
export async function streamAlfred(
  params: {
    message: string;
    walletAddress?: string;
    userId?: string;
    conversationHistory?: ChatMessage[];
    userProfile?: {
      userName?: string;
      userLevel?: string;
      memberSince?: string;
    };
  },
  onToken: (token: string, fullText: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: string) => void
): Promise<void> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 35000); // 35s client timeout

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const url = `${supabaseUrl}/functions/v1/alfred-chat`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: anonKey,
    };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      onError(errData?.error || "Falha na conexão com Alfred");
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      onError("Stream não disponível");
      return;
    }

    const decoder = new TextDecoder();
    let fullText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n")) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            onComplete(fullText);
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              onError(parsed.error);
              return;
            }
            if (parsed.token) {
              fullText = parsed.fullText || fullText + parsed.token;
              onToken(parsed.token, fullText);
            }
          } catch {
            /* skip */
          }
        }
      }
    }

    if (fullText) onComplete(fullText);
    clearTimeout(timeoutId);
  } catch (e) {
    clearTimeout(timeoutId);
    if ((e as Error).name === "AbortError") {
      onError("Algo deu errado. Tente novamente.");
    } else {
      onError((e as Error).message);
    }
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
    if (error) return null;
    return data?.id || null;
  } catch {
    return null;
  }
}

export async function loadSessionMessages(
  sessionId: string
): Promise<ChatMessage[]> {
  try {
    const { data, error } = await supabase
      .from("conversation_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(10);
    if (error || !data) return [];
    return data as ChatMessage[];
  } catch {
    return [];
  }
}

import { supabase } from "@/integrations/supabase/client";
import type { ChatMessage, UserAssetsSnapshot } from "./alfredService";

async function getAccessTokenWithTimeout(timeoutMs = 2500): Promise<string | undefined> {
  try {
    const sessionResult = await Promise.race([
      supabase.auth.getSession(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!sessionResult || !("data" in sessionResult)) return undefined;
    return sessionResult.data?.session?.access_token;
  } catch {
    return undefined;
  }
}

/**
 * Motor experimental Claude (alfred-claude-chat). Mesmo protocolo SSE do
 * alfred-chat (`data: {token, fullText}` ... `data: [DONE]`), então o
 * frontend trata os dois de forma idêntica. Operações chegam como JSON
 * canônico com dryRun:true — prévia apenas, nunca executa.
 */
export async function streamClaude(
  params: {
    message: string;
    walletAddress?: string;
    userId?: string;
    conversationHistory?: ChatMessage[];
    userProfile?: { userName?: string; userLevel?: string; memberSince?: string };
    userAssets?: UserAssetsSnapshot;
    voiceMode?: boolean;
    pageContext?: { path: string; name: string; description: string };
  },
  onToken: (token: string, fullText: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: string) => void
): Promise<void> {
  try {
    const accessToken = await getAccessTokenWithTimeout();
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: anonKey,
    };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    const response = await fetch(`${supabaseUrl}/functions/v1/alfred-claude-chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      onError(errData?.error || "Falha na conexão com o motor Claude");
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      onError("Stream não disponível");
      return;
    }

    const decoder = new TextDecoder();
    let fullText = "";
    let textBuffer = "";

    const handleLine = (line: string): boolean => {
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") return false;
      if (!line.startsWith("data: ")) return false;
      const data = line.slice(6).trim();
      if (data === "[DONE]") {
        onComplete(fullText);
        return true;
      }
      try {
        const parsed = JSON.parse(data);
        if (parsed.error) {
          onError(parsed.error);
          return true;
        }
        if (parsed.token) {
          fullText = parsed.fullText || `${fullText}${parsed.token}`;
          onToken(parsed.token, fullText);
        }
      } catch {
        /* chunk parcial */
      }
      return false;
    };

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });
      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        const line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);
        if (handleLine(line)) return;
      }
    }

    if (textBuffer.trim()) {
      for (const raw of textBuffer.split("\n")) {
        if (handleLine(raw)) return;
      }
    }

    onComplete(fullText);
  } catch (e) {
    onError((e as Error).message);
  }
}

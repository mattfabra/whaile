import { useState, useCallback, useRef, useEffect } from "react";
import { streamAlfred, ChatMessage } from "@/services/alfred/alfredService";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AlfredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface ConfirmationData {
  type: "confirmation_required" | "conditional_order" | "cancel_order";
  operation?: string;
  orderType?: string;
  summary: string;
  details?: Record<string, string>;
  message: string;
  fromToken?: string;
  toToken?: string;
  amount?: number;
  triggerPrice?: number;
  triggerToken?: string;
}

export function useAlfredChat() {
  const [messages, setMessages] = useState<AlfredMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationData, setConfirmationData] = useState<ConfirmationData | null>(null);
  const messageIdCounter = useRef(0);
  const { user, profile } = useAuth();
  const { address } = useUnifiedWallet();

  const genId = () => `msg-${Date.now()}-${++messageIdCounter.current}`;

  // Welcome message on first open
  const initializeWelcome = useCallback(() => {
    if (messages.length > 0) return;

    const userName = profile?.display_name || profile?.username || "Usuário";
    const welcomeMsg = `Olá ${userName}! 👋 Sou Alfred, seu assistente financeiro pessoal. Como posso te ajudar hoje?`;

    setMessages([
      {
        id: genId(),
        role: "assistant",
        content: welcomeMsg,
        timestamp: new Date(),
      },
    ]);
  }, [messages.length, profile]);

  // Try to detect confirmation JSON in response
  const tryParseConfirmation = (text: string): ConfirmationData | null => {
    try {
      // Look for JSON block in the response
      const jsonMatch = text.match(/\{[\s\S]*"type"\s*:\s*"confirmation_required"[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.type === "confirmation_required") {
          return parsed as ConfirmationData;
        }
      }
    } catch {
      // Not JSON, that's fine
    }
    return null;
  };

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMsg: AlfredMessage = {
        id: genId(),
        role: "user",
        content: text.trim(),
        timestamp: new Date(),
      };

      const assistantId = genId();
      const assistantMsg: AlfredMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsLoading(true);

      // Build conversation history for context
      const history: ChatMessage[] = messages
        .filter((m) => !m.isStreaming)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const userProfile = {
        userName: profile?.display_name || profile?.username || undefined,
        userLevel: "iniciante" as string,
        memberSince: profile?.created_at
          ? new Date(profile.created_at).toLocaleDateString("pt-BR")
          : undefined,
      };

      await streamAlfred(
        {
          message: text.trim(),
          walletAddress: address || undefined,
          userId: user?.id,
          conversationHistory: history,
          userProfile,
        },
        // onToken
        (_token, fullText) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: fullText, isStreaming: true }
                : m
            )
          );
        },
        // onComplete
        (fullText) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: fullText, isStreaming: false }
                : m
            )
          );
          setIsLoading(false);

          // Check for confirmation JSON
          const confirmation = tryParseConfirmation(fullText);
          if (confirmation) {
            setConfirmationData(confirmation);
          }
        },
        // onError
        (error) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: `Desculpe, ocorreu um erro: ${error}. Tente novamente.`,
                    isStreaming: false,
                  }
                : m
            )
          );
          setIsLoading(false);
        }
      );
    },
    [isLoading, messages, profile, address, user]
  );

  const dismissConfirmation = useCallback(() => {
    setConfirmationData(null);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isLoading,
    sendMessage,
    confirmationData,
    dismissConfirmation,
    initializeWelcome,
    clearMessages,
  };
}

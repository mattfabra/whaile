import { supabase } from "@/integrations/supabase/client";
import { declaredMemoryContext } from './userMemoryService';
import { buildReadOnlyAnswer, parseSimulationRequest } from './readOnlyWealth';
import { getLiveApyRates } from '@/hooks/useLiveApyRates';
import { readPortfolioPnl } from './portfolioPnl';

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

async function getAccessTokenWithTimeout(timeoutMs = 2500): Promise<string | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const sessionResult = await Promise.race([
      supabase.auth.getSession(),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); }),
    ]);

    if (!sessionResult || !("data" in sessionResult)) {
      return undefined;
    }

    return sessionResult.data?.session?.access_token;
  } catch {
    return undefined;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Stream Whaile via SSE
export interface UserAssetsSnapshot {
  portfolioExposure?: import('./readOnlyWealth').PortfolioExposure;
  portfolioAnalytics?: import('./portfolioAnalytics').PortfolioAnalytics;
  portfolioPnl?: import('./portfolioPnl').PortfolioPnl;
  walletStatus?: "connected" | "loading" | "disconnected";
  solBalance: number;
  tokens: Array<{ mint: string; symbol?: string; amount: number; decimals: number }>;
  positions?: {
    staking?: Array<{
      type: "classic" | "premium";
      tokenBalance: number;
      solEquivalent: number;
      apy?: number;
      valueUsd?: number;
      valueBrl?: number;
      principalSol?: number;
      investedUsd?: number;
      investedBrl?: number | null;
      earningsSol?: number;
      earningsUsd?: number;
      earningsBrl?: number;
      firstDepositAt?: string | null;
      daysActive?: number;
    }>;
    farming?: Array<{
      pool: string;
      amountA: number;
      amountB: number;
      tokenASymbol?: string;
      tokenBSymbol?: string;
      apy?: number;
      valueUsd?: number;
      valueBrl?: number;
    }>;
    liquidity?: Array<{
      pool: string;
      amountA: number;
      amountB: number;
      tokenASymbol?: string;
      tokenBSymbol?: string;
      depositedA?: number;
      depositedB?: number;
      feesA?: number;
      feesB?: number;
      apy?: number;
      valueUsd?: number;
      valueBrl?: number;
      earningsUsd?: number;
      earningsBrl?: number;
      investedBrl?: number;
      firstDepositAt?: string | null;
    }>;

    rwa?: Array<{
      asset: string;
      productKey?: "kamino" | "ondo-dr" | "maple" | "protected" | "gold" | "jupiter-earn-usdc-main";
      amountUsdc: number;
      amountBrl?: number;
      currentValueUsd?: number;
      currentValueBrl?: number;
      apy?: number;
      firstDepositAt?: string | null;
      daysActive?: number;
      yieldUsd?: number;
      yieldBrl?: number;
    }>;
    lending?: Array<{
      productKey?: string;
      obligation?: string;
      token: string;
      amount: number;
      valueUsd?: number;
      valueBrl?: number;
      apy?: number;
      principal?: number;
      principalKnown?: boolean;
      firstDepositAt?: string | null;
      daysActive?: number;
      earningsAmount?: number;
      earningsUsd?: number;
      earningsBrl?: number;
    }>;
    kaminoJlpReadUnavailable?: boolean;
    borrow?: Array<{
      token: string;
      amount: number;
      valueUsd?: number;
      valueBrl?: number;
      apy?: number;
    }>;
    borrowSummary?: {
      collateralValueUsd?: number;
      borrowedValueUsd?: number;
      healthFactor?: number | null;
      liquidationRisk?: "none" | "safe" | "warn" | "danger";
    };
    jupiterEarnReadUnavailable?: boolean;
  };
  portfolioTotals?: {
    walletUsd?: number;
    walletBrl?: number;
    positionsUsd?: number;
    positionsBrl?: number;
    totalUsd?: number;
    totalBrl?: number;
  };
}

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
    userAssets?: UserAssetsSnapshot;
    /** Modo conversa por voz: respostas curtas, sem markdown, feitas para serem faladas. */
    voiceMode?: boolean;
    /** Página em que o usuário está agora (consciência de contexto). */
    pageContext?: { path: string; name: string; description: string };
    /** pt | en — chat + WhatsApp reply language. */
    preferredLanguage?: "pt" | "en";
    /** Latest resolved banker alert for explain-alert mode. */
    activeBankerAlert?: import("@/lib/banker/bankerContext").BankerContext;
    /** Short list of recent news-like alerts (for disambiguation). */
    recentBankerAlerts?: import("@/lib/banker/bankerContext").BankerContext[];
  },
  onToken: (token: string, fullText: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: string) => void
): Promise<void> {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    // Informational questions only; trades retain the original confirmation path.
    const request = parseSimulationRequest(params.message);
    const deterministic = buildReadOnlyAnswer(
      params.message,
      params.userAssets,
      request ? await getLiveApyRates() : undefined,
      readPortfolioPnl(params.walletAddress),
      params.preferredLanguage === 'en' ? 'en' : 'pt',
    );
    if (deterministic) {
      onComplete(deterministic);
      return;
    }
    const accessToken = await getAccessTokenWithTimeout();

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const url = `${supabaseUrl}/functions/v1/alfred-chat`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: anonKey,
    };
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

    console.log('[Whaile Service] POST payload:', {
      hasWalletAddress: !!params.walletAddress,
      walletStatus: params.userAssets?.walletStatus,
      hasUserId: !!params.userId,
    });

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...params, declaredPreferences: declaredMemoryContext(params.userId) }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      onError(errData?.error || "Falha na conexão com Whaile");
      return;
    }

    reader = response.body?.getReader();
    if (!reader) {
      onError("Stream não disponível");
      return;
    }

    const decoder = new TextDecoder();
    let fullText = "";
    let textBuffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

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
            fullText = parsed.fullText || `${fullText}${parsed.token}`;
            onToken(parsed.token, fullText);
          }
        } catch {
          textBuffer = `${line}\n${textBuffer}`;
          break;
        }
      }
    }

    if (textBuffer.trim()) {
      for (let raw of textBuffer.split("\n")) {
        if (!raw) continue;
        if (raw.endsWith("\r")) raw = raw.slice(0, -1);
        if (raw.startsWith(":") || raw.trim() === "") continue;
        if (!raw.startsWith("data: ")) continue;

        const data = raw.slice(6).trim();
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
            fullText = parsed.fullText || `${fullText}${parsed.token}`;
            onToken(parsed.token, fullText);
          }
        } catch {
          /* ignore trailing partial chunks */
        }
      }
    }

    onComplete(fullText);
  } catch (e) {
    onError((e as Error).message);
  } finally {
    if (reader) { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  }
}

// Session management
export async function createSession(): Promise<string | null> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return null;
    const { data, error } = await supabase
      .from("conversation_sessions")
      .insert({ user_id: userData.user.id, channel: "web" })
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

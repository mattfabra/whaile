import { looksLikeFakeReceipt, FAKE_RECEIPT_REPLACEMENT } from "@/lib/alfred/fakeReceiptGuard";
import { assessPriceImpact, formatImpactPct } from "@/lib/swap/priceImpactGuard";
import { useState, useCallback, useRef, useEffect } from "react";
import { hidePartialOperationPayload } from "@/services/alfred/streamPayloadFilter";
import { groundPortfolioResponse, hasOperationPayload, isPortfolioQuestion } from '@/services/alfred/numericGroundingGuard';
import { useLocation } from "react-router-dom";
import { getAlfredPageContext } from "@/config/alfredPages";
import { streamAlfred, ChatMessage, UserAssetsSnapshot } from "@/services/alfred/alfredService";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAlfredWhatsApp, WhatsAppAction } from "@/hooks/useAlfredWhatsApp";
import { jupiterService } from "@/services/solana/jupiterService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { generateAlfredOperationReceipt } from "@/utils/alfredOperationReceipt";
import { buildAlfredUserAssets } from "@/services/alfred/buildUserAssets";
import { publishAlfredSnapshot } from "@/services/alfred/publishSnapshot";
import { CHAT_PAGE_SIZE, chronologicalPage, boundedLiveHistory, readChatSession, writeChatSession, mergeChatHistory } from '@/services/alfred/chatHistory';
import { formatBankerMessage, type BankerEvent } from '@/lib/banker/agentRules';
import {
  bankerContextFromEvent,
  recentNewsBankerAlerts,
  refersToBankerAlert,
  resolveBankerAlertByMention,
  type BankerContext,
} from '@/lib/banker/bankerContext';
import { readBankerAlerts } from '@/services/banker/bankerAlertStore';
import { useLanguage } from '@/contexts/LanguageContext';
import { alfredCopy, alfredFmt, alfredT, alfredTF } from '@/lib/i18n/alfredLocale';
import { intlLocale, uiT, uiTf } from '@/lib/i18n/messages';
import { DEFAULT_LOCALE, readStoredLocale } from '@/lib/i18n/locale';

const TOKEN_ALIASES: Record<string, string> = {
  TETHER: 'USDT', BITCOIN: 'BTC', ETHEREUM: 'ETH', SOLANA: 'SOL',
};
const STABLE_USD = new Set(['USDC', 'USDT']);

const normToken = (s: any): string => {
  const up = String(s || '').toUpperCase();
  if (up.includes('USD COIN')) return 'USDC';
  const m = up.match(/\b([A-Z]{2,10})\b/);
  const sym = m ? m[1] : up;
  return TOKEN_ALIASES[sym] || sym;
};

const parseNum = (s: any): number => {
  if (s === null || s === undefined) return 0;
  const m = String(s).match(/-?\d+(?:[.,]\d+)?/);
  if (!m) return 0;
  const n = parseFloat(m[0].replace(',', '.'));
  return isFinite(n) ? n : 0;
};

const parseLocaleNumber = (raw: any): number => {
  if (raw === null || raw === undefined) return 0;
  let value = String(raw)
    .replace(/R\$|BRL/gi, '')
    .replace(/\s/g, '')
    .replace(/[^0-9,.-]/g, '');
  if (!value) return 0;

  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    value = lastComma > lastDot
      ? value.replace(/\./g, '').replace(',', '.')
      : value.replace(/,/g, '');
  } else if (lastComma >= 0) {
    value = value.replace(/\./g, '').replace(',', '.');
  } else if (lastDot >= 0) {
    const parts = value.split('.');
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) value = parts.join('');
  }

  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

const extractBrlAmount = (...texts: string[]): number => {
  for (const text of texts) {
    const source = String(text || '');
    const matches = [
      ...source.matchAll(/R\$\s*([0-9][\d.,]*)/gi),
      ...source.matchAll(/([0-9][\d.,]*)\s*(?:reais?|BRL)\b/gi),
    ];
    for (const match of matches) {
      const n = parseLocaleNumber(match[1]);
      if (n > 0) return n;
    }
  }
  return 0;
};

const formatBrlPlain = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) return '';
  return Number(value.toFixed(2)).toString();
};

const formatBrlCurrency = (value: number): string =>
  value.toLocaleString(intlLocale(readStoredLocale() || DEFAULT_LOCALE), { style: 'currency', currency: 'BRL' });

const shouldForceBalanceRefreshForAlfred = (text: string): boolean => {
  const lower = String(text || '').toLowerCase();
  return /\b(swap|troca|trocar|vender|comprar|buy|sell|asset|assets|wallet|balance|ativo|ativos|carteira|saldo|portf[oó]lio|portfolio|tenho|have|olha|verifica|confere|check|direito|tudo|todo|todos|all|100%|max|confirmar|confirmo|confirm|yes|sim)\b/.test(lower)
    || /\b(sol|solana|btc|bitcoin|eth|ethereum|usdc|usdt|paxg|usdy|bsol|jitosol)\b/.test(lower);
};

const extractLiquiditySource = (text: string): string => {
  const lower = String(text || '').toLowerCase();
  if (/pagando\s+com[^.\n]*(?:solana|\bsol\b)|\breais?\s+de\s+(?:solana|sol)\b|paying\s+with[^.\n]*(?:solana|\bsol\b)|\b(?:reais?|brl|dollars?|usd)\s+(?:de|of|in)\s+(?:solana|sol)\b/.test(lower)) return 'SOL';
  if (/pagando\s+com[^.\n]*(?:usdc|usd coin)|\breais?\s+de\s+(?:usdc|usd coin)\b|paying\s+with[^.\n]*(?:usdc|usd coin)|\b(?:reais?|brl|dollars?|usd)\s+(?:de|of|in)\s+(?:usdc|usd coin)\b/.test(lower)) return 'USDC';
  if (/pagando\s+com[^.\n]*(?:usdt|tether)|\breais?\s+de\s+(?:usdt|tether)\b|paying\s+with[^.\n]*(?:usdt|tether)|\b(?:reais?|brl|dollars?|usd)\s+(?:de|of|in)\s+(?:usdt|tether)\b/.test(lower)) return 'USDT';
  return '';
};

function normalizeLiquidityConfirmation(conf: ConfirmationData, userText: string): ConfirmationData {
  if (conf.operation !== 'liquidez') return conf;

  const details = { ...(conf.details || {}) };
  const brlFromUser = extractBrlAmount(userText);
  const brlFromDetails = parseLocaleNumber(details.amountBRL || details.amountBrl || details.brl || '') || extractBrlAmount(
    String(details.amountBRL || ''),
    String(details.amountBrl || ''),
    String(details.brl || ''),
    String(details.totalBRL || ''),
    String(details.totalBrl || ''),
    conf.summary || '',
  );
  const brl = brlFromUser || brlFromDetails;

  if (brl > 0) {
    details.amountBRL = formatBrlPlain(brl);
    details.totalBRL = formatBrlCurrency(brl);
    details.amountToken = '';
  }

  const sourceFromDetails = normToken(details.sourceToken || details.source || details.pagarCom || details.payWith);
  const rawSource = ['SOL', 'USDC', 'USDT'].includes(sourceFromDetails)
    ? sourceFromDetails
    : extractLiquiditySource(userText);
  if (['SOL', 'USDC', 'USDT'].includes(rawSource)) {
    details.sourceToken = rawSource;
  }

  return { ...conf, details };
}

/**
 * Re-derives the swap summary using a real Jupiter quote, so the modal
 * always reflects the actual on-chain numbers (not stale LLM math).
 * If the user expressed the value in BRL, the source token amount is
 * recomputed via Jupiter's own SOL/USDC rate × USD-BRL.
 */
class SwapSanityError extends Error {}

async function enrichSwapConfirmation(
  conf: ConfirmationData,
  userText: string,
  _solPriceHint: number,
  brlRate: number,
): Promise<ConfirmationData> {
  const d = conf.details || {};
  let fromTok = normToken(conf.fromToken || d.fromToken || d.from || d.de || d.origem);
  let toTok = normToken(conf.toToken || d.toToken || d.to || d.para || d.destino);
  if (!fromTok || !toTok) {
    const m = (conf.summary || '').match(/([A-Za-z]{2,10})\s*(?:para||->|to)\s*([A-Za-z]{2,10})/i);
    if (m) { fromTok = fromTok || normToken(m[1]); toTok = toTok || normToken(m[2]); }
  }
  if (!fromTok || !toTok) return conf;

  // Detect BRL intent in the user's natural-language request
  const brlMatch = userText.match(/r\$\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*reais/i);
  const brlAmount = brlMatch ? parseNum(brlMatch[1] || brlMatch[2]) : 0;

  let fromAmount = conf.amount && conf.amount > 0
    ? conf.amount
    : parseNum(d.fromAmount || d.amount || d.de || d.from || d.valor);

  if (brlAmount > 0 && !(brlRate > 0)) {
    throw new SwapSanityError(alfredCopy(
      'Não consegui a cotação do dólar agora.',
      "Couldn't get the dollar quote right now.",
    ));
  }
  let derivedFromBrl = false;

  // If user spoke in BRL, re-derive fromAmount from a real Jupiter price
  if (brlAmount > 0 && brlRate > 0) {
    try {
      let usdPerFrom = 0;
      if (STABLE_USD.has(fromTok)) {
        usdPerFrom = 1;
      } else {
        const probe = await jupiterService.getQuote(fromTok, 'USDC', 1);
        usdPerFrom = probe?.outputAmount || 0;
      }
      if (usdPerFrom > 0) {
        const brlPerFrom = usdPerFrom * brlRate;
        if (brlPerFrom > 0) { fromAmount = brlAmount / brlPerFrom; derivedFromBrl = true; }
      }
    } catch (e) {
      console.warn('[Whaile] enrich price probe failed', e);
    }
    if (!derivedFromBrl) {
      throw new SwapSanityError(alfredCopy(
        'Não consegui a cotação ao vivo dessa moeda agora.',
        "Couldn't get a live quote for that token right now.",
      ));
    }
  }

  if (!fromAmount || fromAmount <= 0) return conf;

  // Real Jupiter quote for the exact swap that will be executed
  let quote;
  try {
    quote = await jupiterService.getQuote(fromTok, toTok, fromAmount);
  } catch (e) {
    console.warn('[Whaile] enrich quote failed', e);
    return conf;
  }
  if (!quote || !quote.outputAmount) {
    if (brlAmount > 0) {
      throw new SwapSanityError(alfredCopy(
        'A Jupiter não devolveu cotação para essa troca agora.',
        'Jupiter did not return a quote for this swap right now.',
      ));
    }
    return conf;
  }

  const outAmount = quote.outputAmount;
  const impactCheck = assessPriceImpact({
    priceImpactFraction: quote.priceImpact,
    inputAmount: fromAmount,
    outputAmount: outAmount,
    inputPriceUsd: STABLE_USD.has(fromTok) ? 1 : 0,
    outputPriceUsd: STABLE_USD.has(toTok) ? 1 : 0,
    requireAssessment: quote.priceImpact == null || quote.source === 'titan',
  });
  if (impactCheck.level === 'blocked') {
    throw new SwapSanityError(
      quote.priceImpact == null
        ? alfredCopy(
          'Swap bloqueado pela trava de segurança da Whaile: impacto de preço indisponível para esta rota. Tente um valor menor ou mais tarde.',
          'Swap blocked by Whaile safety lock: price impact unavailable for this route. Try a smaller amount or later.',
        )
        : alfredFmt(
          `Swap bloqueado pela trava de segurança da Whaile: impacto de preço de ${formatImpactPct(impactCheck.impactPct)}${impactCheck.valueLossPct !== null ? ` e perda estimada de ${formatImpactPct(impactCheck.valueLossPct)}` : ''}. Esse par está sem liquidez suficiente no momento. Tente um valor menor ou mais tarde.`,
          `Swap blocked by Whaile safety lock: price impact of ${formatImpactPct(impactCheck.impactPct)}${impactCheck.valueLossPct !== null ? ` and estimated loss of ${formatImpactPct(impactCheck.valueLossPct)}` : ''}. This pair lacks enough liquidity right now. Try a smaller amount or later.`,
        ),
    );
  }

  // BRL total — derive from whichever side is USD-denominated
  let totalBRL = '';
  let cotacao = '';
  if (brlRate > 0) {
    let usdValue = 0;
    if (STABLE_USD.has(toTok)) usdValue = outAmount;
    else if (STABLE_USD.has(fromTok)) usdValue = fromAmount;
    else {
      try {
        const p = await jupiterService.getQuote(fromTok, 'USDC', fromAmount);
        usdValue = p?.outputAmount || 0;
      } catch { /* ignore */ }
    }
    // Sanity: o valor em reais da troca precisa bater com o que o usuário pediu.
    if (brlAmount > 0) {
      const gotBrl = usdValue * brlRate;
      if (!(gotBrl > 0) || Math.abs(gotBrl - brlAmount) / brlAmount > 0.15) {
        throw new SwapSanityError(alfredCopy(
          'A estimativa da troca não bateu com o valor pedido.',
          'The swap estimate did not match the requested amount.',
        ));
      }
    }
    if (usdValue > 0) {
      totalBRL = `R$ ${(usdValue * brlRate).toFixed(2).replace('.', ',')}`;
      if (!STABLE_USD.has(fromTok) && fromAmount > 0) {
        const brlPerFrom = (usdValue / fromAmount) * brlRate;
        cotacao = `R$ ${brlPerFrom.toFixed(2).replace('.', ',')}/${fromTok}`;
      }
    }
  }

  const fmt = (n: number) => n >= 1 ? n.toFixed(4) : n.toFixed(6);
  const newDetails: Record<string, string> = {
    ...d,
    de: `${fmt(fromAmount)} ${fromTok}`,
    para: `~${fmt(outAmount)} ${toTok}`,
  };
  if (cotacao) newDetails.cotacao = cotacao;
  newDetails.impacto = impactCheck.level === 'warning'
    ? alfredFmt(
      `Atenção: ${formatImpactPct(impactCheck.worstPct)} (você vai receber menos que o preço de mercado)`,
      `Warning: ${formatImpactPct(impactCheck.worstPct)} (you will receive less than the market price)`,
    )
    : formatImpactPct(impactCheck.impactPct);
  if (totalBRL) newDetails.totalBRL = totalBRL;

  return {
    ...conf,
    summary: alfredFmt(
      `Trocar ${fmt(fromAmount)} ${fromTok} por ~${fmt(outAmount)} ${toTok}`,
      `Swap ${fmt(fromAmount)} ${fromTok} for ~${fmt(outAmount)} ${toTok}`,
    ),
    details: newDetails,
    fromToken: fromTok,
    toToken: toTok,
    amount: fromAmount,
  };
}

export interface AlfredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  /** True while an operation payload is still arriving and is hidden from view */
  isPreparingOperation?: boolean;
  /** Structured banker alert metadata (not shown; sent to alfred-chat). */
  bankerContext?: import("@/lib/banker/bankerContext").BankerContext;
}

export interface ConfirmationData {
  /** Unique id assigned when the proposal is created — used to remount the modal */
  id?: string;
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

export interface AlfredExecutionResult {
  success: boolean;
  txSignature?: string;
  error?: string;
  actualOutput?: number;
  outputSymbol?: string;
  pending?: boolean;
}

export function useAlfredChat() {
  const { user, profile } = useAuth();
  const { locale } = useLanguage();
  const { address, solBalance, tokens, isLoadingBalance, isConnected, isLoading: privyLoading, refreshBalance } = useUnifiedWallet();
  const cacheOwner = user?.id ? `user:${user.id}` : address ? `wallet:${address}` : null;
  const activeCacheOwner = useRef(cacheOwner);
  const cacheHydrating = useRef(true);
  const cacheSavedTurn = useRef('');
  const [messages, setMessageState] = useState<AlfredMessage[]>(() => readChatSession(cacheOwner));
  const [historyReady, setHistoryReady] = useState(() => !user?.id || readChatSession(cacheOwner).length > 0);
  const historyWindowShifted = useRef(false);
  const setMessages = useCallback((update: React.SetStateAction<AlfredMessage[]>) => {
    setMessageState(previous => {
      const next = typeof update === 'function' ? update(previous) : update;
      if (next.length > CHAT_PAGE_SIZE) historyWindowShifted.current = true;
      return boundedLiveHistory(next);
    });
  }, []);
  const [olderMessages, setOlderMessages] = useState<AlfredMessage[] | null>(null);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const historyCursor = useRef<{ at: string; id: string } | null>(null);
  const historyBusy = useRef(false);
  const historyGeneration = useRef(0);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationData, setConfirmationData] = useState<ConfirmationData | null>(null);
  // Operation currently being executed on-chain. While it's set, any new
  // proposal coming from Whaile is queued instead of racing with the
  // completion of the running one (which used to wipe the new modal).
  const executingRef = useRef<ConfirmationData | null>(null);
  const pendingConfirmationRef = useRef<ConfirmationData | null>(null);
  const messageIdCounter = useRef(0);

  // Página atual — o Whaile usa isso para responder com consciência de contexto
  const location = useLocation();
  const pageContextRef = useRef(getAlfredPageContext(location.pathname));
  useEffect(() => {
    pageContextRef.current = getAlfredPageContext(location.pathname);
  }, [location.pathname, locale]);
  const { prices: cryptoPrices } = useCryptoPrices();
  const earn = usePositionsSnapshot();
  const { positions: lendingPositions } = useKaminoLendingPositions(address);
  const { snapshot: borrowSnap } = useKaminoBorrowPositions(address);
  const { handleWhatsAppAction } = useAlfredWhatsApp();
  const profileDisplayName = profile?.display_name || profile?.username || uiT('home.investor');
  const profileMemberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(intlLocale(locale))
    : undefined;

  // Persistence: session id for the current user's Whaile conversation
  const sessionIdRef = useRef<string | null>(null);
  const historyLoadedRef = useRef<string | null>(null); // user id we've loaded for

  // Live refs so async loops can observe up-to-date state
  const isLoadingBalanceRef = useRef(isLoadingBalance);
  const addressRef = useRef(address);
  const authenticatedRef = useRef(isConnected || !!user);
  const privyReadyRef = useRef(!privyLoading);
  useEffect(() => {
    isLoadingBalanceRef.current = isLoadingBalance;
  }, [isLoadingBalance]);
  useEffect(() => {
    addressRef.current = address;
  }, [address]);
  useEffect(() => {
    authenticatedRef.current = isConnected || !!user;
  }, [isConnected, user]);
  useEffect(() => {
    privyReadyRef.current = !privyLoading;
  }, [privyLoading]);

  const genId = () => `msg-${Date.now()}-${++messageIdCounter.current}`;

  /**
   * Single entry point for opening a confirmation modal.
   * If an operation is still executing, the proposal is queued and flushed as
   * soon as that operation finishes — so one operation never eats another.
   */
  const presentConfirmation = useCallback((data: ConfirmationData) => {
    const stamped: ConfirmationData = {
      ...data,
      id: data.id || `conf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };

    if (executingRef.current) {
      pendingConfirmationRef.current = stamped;
      setMessages((prev) => [
        ...prev,
        {
          id: genId(),
          role: "assistant" as const,
          content:
            uiT("chat.busyPrevOp"),
          timestamp: new Date(),
        },
      ]);
      return;
    }

    setConfirmationData(stamped);
  }, []);

  /** Called by the execution layer right before the transaction is sent. */
  const beginExecution = useCallback((data: ConfirmationData) => {
    executingRef.current = data;
  }, []);


  // Load existing conversation from Supabase (or create a session) once user is known
  useEffect(() => {
    const userId = user?.id;
    const generation = ++historyGeneration.current;
    sessionIdRef.current = null;
    historyWindowShifted.current = false;
    activeCacheOwner.current = cacheOwner;
    cacheHydrating.current = true;
    cacheSavedTurn.current = '';
    const cached = readChatSession(cacheOwner);
    setMessages(cached);
    setHistoryReady(!userId || cached.length > 0);
    setOlderMessages(null);
    setHasOlderMessages(false);
    historyCursor.current = null;
    historyBusy.current = false;
    setLoadingOlderMessages(false);
    if (!userId) { sessionIdRef.current = null; historyLoadedRef.current = null; return; }
    historyLoadedRef.current = userId;

    (async () => {
      try {
        // Sessão do site é sempre a do canal "web". A conversa do WhatsApp vive
        // em outra sessão e não deve aparecer aqui — só os recibos de operação,
        // que o backend grava também na sessão web.
        const { data: existingSessions } = await supabase
          .from('conversation_sessions')
          .select('id')
          .eq('user_id', userId)
          .eq('channel', 'web')
          .order('updated_at', { ascending: false })
          .limit(1);

        let sessionId = existingSessions?.[0]?.id as string | undefined;

        if (!sessionId) {
          const { data: created, error: createErr } = await supabase
            .from('conversation_sessions')
            .insert({ user_id: userId, channel: 'web', wallet_address: addressRef.current || null } as any)
            .select('id')
            .single();
          if (createErr) throw createErr;
          sessionId = created.id;
        }

        if (!sessionId || generation !== historyGeneration.current) return;
        sessionIdRef.current = sessionId;

        // Load messages
        const { data: msgs } = await supabase
          .from('conversation_messages')
          .select('id, role, content, created_at')
          .eq('session_id', sessionId)
          .in('role', ['user', 'assistant'])
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(CHAT_PAGE_SIZE + 1);

        if (generation !== historyGeneration.current) return;
        setHasOlderMessages((msgs?.length ?? 0) > CHAT_PAGE_SIZE);
        const page = chronologicalPage(msgs || []);
        const oldest = page[0];
        historyCursor.current = oldest ? { at: oldest.created_at, id: oldest.id } : null;

        if (msgs && msgs.length > 0) {
          const cleaned = page
            .filter((m: any) => m.role === 'user' || m.role === 'assistant')
            .map((m: any) => {
              const raw = m.content || '';
              // Strip any legacy raw confirmation/whatsapp JSON that may have
              // been persisted before the client-side cleaner was in place.
              const content = m.role === 'assistant' ? stripJsonFromText(raw) : raw;
              return {
                id: m.id,
                role: m.role as 'user' | 'assistant',
                content,
                timestamp: new Date(m.created_at),
              };
            })
            // Drop empty assistant bubbles left after stripping JSON-only
            // responses, and collapse adjacent duplicates that came from
            // the old double-persistence bug (client + edge function).
            .filter((m, i, arr) => {
              if (!m.content.trim()) return false;
              const prev = arr[i - 1];
              return !(prev && prev.role === m.role && prev.content === m.content);
            });

          // Preserve recently sent local messages while the remote write catches up.
          setMessages(local => mergeChatHistory(cleaned, local));
        }

      } catch (e) {
        console.error('[Whaile] Failed to load conversation history:', e);
      } finally {
        if (generation === historyGeneration.current) setHistoryReady(true);
      }
    })();
    return () => { historyGeneration.current++; };
  }, [user?.id, cacheOwner]);

  useEffect(() => {
    if (activeCacheOwner.current !== cacheOwner) return;
    if (cacheHydrating.current) { cacheHydrating.current = false; return; }
    // Save the user message immediately, but never serialize each streamed token.
    const lastComplete = [...messages].reverse().find(m => !m.isStreaming);
    const turn = lastComplete ? `${lastComplete.id}:${lastComplete.content}` : '';
    if (messages.some(m => m.isStreaming) && cacheSavedTurn.current === turn) return;
    cacheSavedTurn.current = turn;
    writeChatSession(cacheOwner, messages);
  }, [cacheOwner, messages]);

  const loadOlderMessages = useCallback(async () => {
    const sid = sessionIdRef.current;
    let cursor = historyCursor.current;
    if (!sid || !cursor || historyBusy.current || (!hasOlderMessages && !historyWindowShifted.current)) return;
    const generation = historyGeneration.current;
    historyBusy.current = true;
    setLoadingOlderMessages(true);
    try {
      // Re-anchor after recent messages evict older ones; synthetic local IDs
      // must never be used as database cursors.
      if (historyWindowShifted.current) {
        const { data: recent, error: recentError } = await supabase.from('conversation_messages')
          .select('id, created_at').eq('session_id', sid).in('role', ['user', 'assistant'])
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(CHAT_PAGE_SIZE);
        if (recentError) throw recentError;
        const oldest = chronologicalPage(recent || [])[0];
        if (!oldest || generation !== historyGeneration.current) return;
        cursor = { at: oldest.created_at, id: oldest.id };
        historyWindowShifted.current = false;
      }
      const { data, error } = await supabase.from('conversation_messages')
        .select('id, role, content, created_at').eq('session_id', sid)
        .in('role', ['user', 'assistant'])
        .or(`created_at.lt.${cursor.at},and(created_at.eq.${cursor.at},id.lt.${cursor.id})`)
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .limit(CHAT_PAGE_SIZE + 1);
      if (error) throw error;
      if (generation !== historyGeneration.current) return;
      const page = chronologicalPage(data || []);
      const oldest = page[0];
      historyCursor.current = oldest ? { at: oldest.created_at, id: oldest.id } : cursor;
      setHasOlderMessages((data?.length ?? 0) > CHAT_PAGE_SIZE);
      setOlderMessages(page.map(m => ({ id: m.id, role: m.role as 'user' | 'assistant', content: m.role === 'assistant' ? stripJsonFromText(m.content || '') : m.content || '', timestamp: new Date(m.created_at) })).filter(m => m.content.trim()));
    } catch {
      if (generation === historyGeneration.current) toast.error(alfredT('chat.loadOlderError'));
    } finally {
      if (generation === historyGeneration.current) { historyBusy.current = false; setLoadingOlderMessages(false); }
    }
  }, [hasOlderMessages]);
  const showRecentMessages = useCallback(() => {
    setOlderMessages(null);
    // Local messages may use synthetic ids: reset cursor from the next database read.
    historyCursor.current = null;
    historyWindowShifted.current = false;
    const sid = sessionIdRef.current;
    const generation = historyGeneration.current;
    if (!sid) return;
    void supabase.from('conversation_messages').select('id, created_at').eq('session_id', sid)
      .in('role', ['user', 'assistant']).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(CHAT_PAGE_SIZE + 1)
      .then(({ data }) => {
        if (generation !== historyGeneration.current) return;
        const oldest = chronologicalPage(data || [])[0];
        historyCursor.current = oldest ? { at: oldest.created_at, id: oldest.id } : null;
        setHasOlderMessages((data?.length ?? 0) > CHAT_PAGE_SIZE);
      });
  }, []);

  // Persist a single message (best effort)
  const persistMessage = useCallback(async (role: 'user' | 'assistant', content: string) => {
    const sid = sessionIdRef.current;
    if (!sid || !content?.trim()) return;
    try {
      await supabase.from('conversation_messages').insert({
        session_id: sid,
        role,
        content,
      } as any);
      // Bump session updated_at
      await supabase
        .from('conversation_sessions')
        .update({ updated_at: new Date().toISOString() } as any)
        .eq('id', sid);
    } catch (e) {
      console.warn('[Whaile] Failed to persist message:', e);
    }
  }, []);

  // Welcome message on first open (only when no history exists)
  const initializeWelcome = useCallback(() => {
    if (!historyReady || messages.length > 0) return;

    const welcomeMsg = uiTf('chat.welcome', profileDisplayName);

    setMessages([
      {
        id: genId(),
        role: "assistant",
        content: welcomeMsg,
        timestamp: new Date(),
      },
    ]);
  }, [historyReady, messages.length, profileDisplayName, locale]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length !== 1 || prev[0].role !== "assistant") return prev;
      if (!/^(Olá|Hello) /.test(prev[0].content)) return prev;
      return [{ ...prev[0], content: uiTf('chat.welcome', profileDisplayName) }];
    });
  }, [profileDisplayName, locale]);

  // Find a JSON object inside `text` that contains `"type":"<oneOf>"`.
  // Uses brace-balanced scanning (ignoring braces inside strings) to find
  // the real closing `}` even when there are nested objects like `details`.
  const findJsonBlock = (
    text: string,
    types: string[]
  ): { jsonText: string; start: number; end: number } | null => {
    // Strip explicit ```json fences first to avoid balancing across fences
    const fenceRegex = /```(?:json)?\s*([\s\S]*?)\s*```/g;
    let fenceMatch: RegExpExecArray | null;
    while ((fenceMatch = fenceRegex.exec(text)) !== null) {
      const inner = fenceMatch[1];
      const innerHit = scanForBalancedJson(inner, types);
      if (innerHit) {
        return {
          jsonText: innerHit.jsonText,
          start: fenceMatch.index,
          end: fenceMatch.index + fenceMatch[0].length,
        };
      }
    }
    return scanForBalancedJson(text, types);
  };

  const scanForBalancedJson = (
    text: string,
    types: string[]
  ): { jsonText: string; start: number; end: number } | null => {
    // Locate any of the type markers, then walk back to its enclosing `{`
    const typeAlt = types.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const markerRegex = new RegExp(`"type"\\s*:\\s*"(?:${typeAlt})"`);
    const markerMatch = text.match(markerRegex);
    if (!markerMatch || markerMatch.index === undefined) return null;

    // Walk backwards to find the enclosing `{` for this object.
    // Count braces (in reverse) to handle nested siblings.
    let depth = 0;
    let start = -1;
    for (let i = markerMatch.index; i >= 0; i--) {
      const ch = text[i];
      if (ch === '}') depth++;
      else if (ch === '{') {
        if (depth === 0) { start = i; break; }
        depth--;
      }
    }
    if (start < 0) return null;

    // Walk forward from `start`, balancing braces and respecting strings.
    let inString = false;
    let escape = false;
    let braceDepth = 0;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === '{') braceDepth++;
      else if (ch === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          return { jsonText: text.slice(start, i + 1), start, end: i + 1 };
        }
      }
    }
    return null;
  };

  const ALL_JSON_TYPES = [
    'confirmation_required',
    'conditional_order',
    'cancel_order',
    'whatsapp_action',
    'withdraw_funds',
  ];

  // Strip JSON blocks from displayed text (including code fences).
  const stripJsonFromText = (text: string): string => {
    let cleaned = text;
    // Loop in case the response contains multiple JSON blocks
    for (let safety = 0; safety < 5; safety++) {
      const hit = findJsonBlock(cleaned, ALL_JSON_TYPES);
      if (!hit) break;
      cleaned = cleaned.slice(0, hit.start) + cleaned.slice(hit.end);
    }
    // Also strip leftover empty ```json fences
    cleaned = cleaned.replace(/```(?:json)?\s*```/g, '');
    // Compact residual whitespace
    return cleaned.replace(/\n{3,}/g, '\n\n').trim();
  };

  const formatAssistantText = (text: string): string => {
    const visible = stripJsonFromText(text).replace(/\r\n?/g, '\n');
    return visible
      .replace(/([.!?\]])[ \t]+•[ \t]+/g, '$1\n\n• ')
      .replace(/\n[ \t]*•[ \t]+/g, '\n\n• ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/([^\n])\n(💬[ \t]*Em resumo)/g, '$1\n\n$2');
  };

  // Try to detect confirmation/conditional order JSON in response
  const tryParseConfirmation = (text: string): ConfirmationData | null => {
    try {
      const hit = findJsonBlock(text, [
        'confirmation_required',
        'conditional_order',
        'cancel_order',
      ]);
      if (!hit) return null;
      const parsed = JSON.parse(hit.jsonText);
      if (['confirmation_required', 'conditional_order', 'cancel_order'].includes(parsed.type)) {
        return parsed as ConfirmationData;
      }
    } catch (e) {
      console.warn('[Whaile] tryParseConfirmation failed:', e);
    }
    return null;
  };

  // Try to detect whatsapp_action JSON in response
  const tryParseWhatsAppAction = (text: string): WhatsAppAction | null => {
    try {
      const hit = findJsonBlock(text, ['whatsapp_action']);
      if (!hit) return null;
      const parsed = JSON.parse(hit.jsonText);
      if (parsed.type === 'whatsapp_action') {
        return parsed as WhatsAppAction;
      }
    } catch (e) {
      console.warn('[Whaile] tryParseWhatsAppAction failed:', e);
    }
    return null;
  };

  // Handle conditional order creation
  const handleConditionalOrder = useCallback(async (data: ConfirmationData) => {
    if (!user?.id || !address) return;
    try {
      if (data.type === "conditional_order") {
        const isPortfolioAlert = data.orderType === "portfolio_alert";
        const { error } = await supabase.from("conditional_orders").insert({
          user_id: user.id,
          wallet_address: address,
          type: isPortfolioAlert ? "portfolio_alert" : (data.orderType || "alert"),
          from_token: data.fromToken || null,
          to_token: data.toToken || null,
          amount: data.amount || null,
          trigger_price: data.triggerPrice ?? 0,
          trigger_token: data.triggerToken || (isPortfolioAlert ? "PORTFOLIO" : "SOL"),
          status: "active",
        } as any);
        if (error) throw error;
        toast.success(isPortfolioAlert ? alfredT("chat.toastPortfolioAlert") : alfredT("chat.toastConditionalOrder"));
      } else if (data.type === "cancel_order") {
        const { error } = await supabase
          .from("conditional_orders")
          .update({ status: "cancelled", updated_at: new Date().toISOString() } as any)
          .eq("user_id", user.id)
          .eq("trigger_token", data.triggerToken!)
          .eq("status", "active");
        if (error) throw error;
        toast.success(alfredT("chat.toastOrderCancelled"));
      }
    } catch (e) {
      console.error("Conditional order error:", e);
      toast.error(alfredT("chat.toastOrderError"));
    }
  }, [user, address]);

  const sendMessage = useCallback(
    async (text: string, opts?: { voiceMode?: boolean }) => {
      if (!text.trim() || isLoading) return;
      setOlderMessages(null);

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
      void persistMessage('user', userMsg.content);

      console.log('[Whaile] Pre-send wallet state:', {
        privyReady: privyReadyRef.current,
        authenticated: authenticatedRef.current,
        isConnected,
        hasAddress: !!address,
        isLoadingBalance: isLoadingBalanceRef.current,
        hasUser: !!user?.id,
      });

      const resolvedAddress = addressRef.current;
      let snapshotSolBalance = solBalance;
      let snapshotTokens = tokens;
      let hasFreshSnapshot = false;

      if (resolvedAddress && shouldForceBalanceRefreshForAlfred(text)) {
        void refreshBalance().then((fresh) => {
          if (!fresh) return;
          void publishAlfredSnapshot({
            userId: user?.id,
            walletAddress: resolvedAddress,
            snapshot: buildAlfredUserAssets({
              walletStatus: "connected",
              solBalance: fresh.solBalance,
              tokens: fresh.tokens,
              earn,
              cryptoPrices,
              lendingPositions,
              borrowSnap,
            }),
            force: true,
          });
        }).catch((err) => {
          console.warn('[Whaile] Forced balance refresh failed:', err);
        });
      }

      // Determine wallet status — anchored on privyReady to avoid premature "disconnected".
      let walletStatus: "connected" | "loading" | "disconnected";
      if (!privyReadyRef.current) {
        walletStatus = "loading";
      } else if (!authenticatedRef.current) {
        walletStatus = "disconnected";
      } else if (!resolvedAddress) {
        walletStatus = "loading";
      } else if (isLoadingBalanceRef.current && !hasFreshSnapshot) {
        walletStatus = "loading";
      } else {
        walletStatus = "connected";
      }

      console.log('[Whaile] Post-wait wallet state:', {
        walletStatus,
        resolvedAddress: resolvedAddress?.slice(0, 8) ?? null,
      });

      // Build conversation history for context
      const history: ChatMessage[] = messages
        .filter((m) => !m.isStreaming)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      // Structured banker alerts (from store + chat bubbles) for explain-alert mode.
      const fromStore = readBankerAlerts(cacheOwner).map((a) =>
        bankerContextFromEvent(a),
      );
      const fromMessages = messages
        .filter((m) => m.bankerContext)
        .map((m) => m.bankerContext!) as BankerContext[];
      const mergedById = new Map<string, BankerContext>();
      for (const a of [...fromStore, ...fromMessages]) {
        if (a?.alertId) mergedById.set(a.alertId, a);
      }
      const recentAlerts = recentNewsBankerAlerts([...mergedById.values()]);
      let activeBankerAlert: BankerContext | null =
        resolveBankerAlertByMention(text, recentAlerts) ||
        (refersToBankerAlert(text) && recentAlerts.length === 1 ? recentAlerts[0] : null) ||
        (refersToBankerAlert(text) && recentAlerts.length > 1 ? null : null);
      // Always pass the short list so the server can disambiguate.
      const recentBankerAlerts = recentAlerts.slice(0, 3);

      const userProfile = {
        userName: profileDisplayName,
        userLevel: "iniciante" as string,
        memberSince: profileMemberSince,
      };

      // Snapshot canônico — MESMO builder usado pelo publicador que alimenta o
      // Whaile do WhatsApp. Se mudar aqui, muda nos dois canais.
      const userAssets: UserAssetsSnapshot = buildAlfredUserAssets({
        walletStatus,
        solBalance: snapshotSolBalance,
        tokens: snapshotTokens,
        earn,
        cryptoPrices,
        lendingPositions,
        borrowSnap,
      });

      // Publica para o servidor (WhatsApp/Telegram lêem essa foto).
      void publishAlfredSnapshot({
        userId: user?.id,
        walletAddress: resolvedAddress,
        snapshot: userAssets,
        force: true,
      });

      console.log('[Whaile] Sending snapshot:', {
        walletStatus,
        address: resolvedAddress?.slice(0, 8),
        solBalance: userAssets.solBalance,
        tokenCount: userAssets.tokens.length,
        isLoadingBalance: isLoadingBalanceRef.current,
      });

      try {
        await streamAlfred(
          {
            message: text.trim(),
            walletAddress: resolvedAddress || undefined,
            userId: user?.id,
            conversationHistory: history,
            userProfile,
            userAssets,
            voiceMode: opts?.voiceMode || undefined,
            pageContext: pageContextRef.current,
            preferredLanguage: locale,
            activeBankerAlert: activeBankerAlert || undefined,
            recentBankerAlerts,
          },
          // onToken
          (_token, fullText) => {
            // Buffer patrimonial prose until verification; preserve operation JSON.
            if (isPortfolioQuestion(text) && !hasOperationPayload(fullText)) return;
            const { visible, preparing } = hidePartialOperationPayload(stripJsonFromText(fullText));
            const displayText = groundPortfolioResponse(formatAssistantText(visible), userAssets, text);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: displayText, isStreaming: true, isPreparingOperation: preparing }
                  : m
              )
            );
          },
          // onComplete
          (fullText) => {
            const whatsappAction = tryParseWhatsAppAction(fullText);
            if (whatsappAction) {
              handleWhatsAppAction(whatsappAction);
            }

            // Saque em reais (MoonPay): abre a tela de saque de qualquer página
            try {
              const withdrawHit = findJsonBlock(fullText, ['withdraw_funds']);
              if (withdrawHit) {
                const parsedWithdraw = JSON.parse(withdrawHit.jsonText);
                if (parsedWithdraw?.type === 'withdraw_funds') {
                  window.dispatchEvent(
                    new CustomEvent('whaile:withdraw', { detail: { token: parsedWithdraw.token } })
                  );
                }
              }
            } catch (e) {
              console.warn('[Whaile] withdraw_funds parse failed:', e);
            }

            const confirmation = tryParseConfirmation(fullText);
            
            // Strip JSON from displayed text
            const cleanText = formatAssistantText(fullText).trim();
            const rawDisplay = cleanText || (confirmation ? uiT("chat.preparingYourOp") : fullText);
            // Sem JSON de confirmação não há operação: nunca exibir recibo simulado.
            const displayText = !confirmation && looksLikeFakeReceipt(rawDisplay)
              ? FAKE_RECEIPT_REPLACEMENT
              : hasOperationPayload(fullText) ? rawDisplay : groundPortfolioResponse(rawDisplay, userAssets, text);

            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: displayText, isStreaming: false, isPreparingOperation: false }
                  : m
              )
            );
            setIsLoading(false);
            void persistMessage('assistant', displayText);

            if (confirmation) {
              if (confirmation.type === "conditional_order" || confirmation.type === "cancel_order") {
                handleConditionalOrder(confirmation);
              } else if (confirmation.operation === "liquidez") {
                const normalized = normalizeLiquidityConfirmation(confirmation, text.trim());
                presentConfirmation(normalized);
              } else if (confirmation.operation === "swap") {
                // Re-derive swap numbers from a real Jupiter quote so the modal
                // never shows numbers that diverge from what will actually be
                // executed on-chain. Falls back to the LLM proposal on error.
                enrichSwapConfirmation(confirmation, text.trim(), earn.solPrice || 0, earn.brlRate || 0)
                  .then((enriched) => {
                    presentConfirmation(enriched);
                  })
                  .catch((err) => {
                    if (err instanceof SwapSanityError) {
                      // Nunca abre o modal com números suspeitos.
                      const warn = `${err.message}${alfredT('chat.swapSanityGuard')}`;
                      setMessages((prev) =>
                        prev.map((m) => (m.id === assistantId ? { ...m, content: warn } : m))
                      );
                      return;
                    }
                    console.warn('[Whaile] enrichSwap failed, using LLM proposal:', err);
                    presentConfirmation(confirmation);
                  });
              } else {
                presentConfirmation(confirmation);
              }

            }
          },
          // onError
          (error) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: alfredTF('chat.errWithDetail', [String(error)]),
                      isStreaming: false,
                    }
                  : m
              )
            );
            setIsLoading(false);
          }
        );
      } catch (error) {
        console.error("Unexpected Whaile chat error:", error);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: alfredT("chat.errUnexpected"),
                  isStreaming: false,
                }
              : m
          )
        );
        setIsLoading(false);
      }
    },
    [isLoading, messages, profileDisplayName, profileMemberSince, address, user, solBalance, tokens, earn, isLoadingBalance, isConnected, handleWhatsAppAction, handleConditionalOrder, persistMessage, refreshBalance, cryptoPrices]
  );

  const confirmOperation = useCallback(async (
    executionResult?: AlfredExecutionResult,
    executedData?: ConfirmationData
  ) => {
    // Always describe the operation that was actually executed — never the
    // one currently on screen, which may already be a newer proposal.
    const opData = executedData || executingRef.current || confirmationData;

    // Release the execution lock before flushing any queued proposal.
    executingRef.current = null;

    const flushPending = () => {
      const pending = pendingConfirmationRef.current;
      if (pending) {
        pendingConfirmationRef.current = null;
        setConfirmationData(pending);
        return true;
      }
      return false;
    };

    if (!opData) {
      if (!flushPending()) setConfirmationData(null);
      return;
    }

    const pushAssistant = (content: string) => {
      setMessages((prev) => [
        ...prev,
        { id: genId(), role: "assistant" as const, content, timestamp: new Date() },
      ]);
      void persistMessage('assistant', content);
    };

    if (executionResult) {
      const solscanLink = executionResult.txSignature
        ? `\n\n[${alfredT('chat.viewSolscan')}](https://solscan.io/tx/${executionResult.txSignature})`
        : '';

      if (executionResult.pending) {
        pushAssistant(`${alfredT('chat.txPendingConfirm')}${solscanLink}`);
      } else if (executionResult.success) {
        pushAssistant(generateAlfredOperationReceipt(opData) + solscanLink);
      } else {
        pushAssistant(alfredTF('chat.opFailed', [executionResult.error || alfredT('chat.unknownError')]));
      }
    } else {
      // Safety guard: a financial operation is only successful after the
      // executor returns a real result. Never fabricate a receipt from chat.
      pushAssistant(alfredT('chat.noNetworkConfirm'));
    }

    // Only clear the modal if it still shows the operation we just executed.
    // Otherwise the user already has a newer proposal on screen — keep it.
    setConfirmationData((prev) => {
      if (!prev) return null;
      if (opData.id && prev.id && prev.id !== opData.id) return prev;
      return null;
    });

    flushPending();
  }, [confirmationData, persistMessage]);


  const cancelOperation = useCallback(() => {
    setMessages((prev) => [
      ...prev,
      {
        id: genId(),
        role: "assistant" as const,
        content: alfredT("chat.opCancelled"),
        timestamp: new Date(),
      },
    ]);
    executingRef.current = null;
    const pending = pendingConfirmationRef.current;
    pendingConfirmationRef.current = null;
    setConfirmationData(pending || null);
  }, []);


  const dismissConfirmation = useCallback(() => {
    setConfirmationData(null);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Banker proativo: mensagens geradas fora do turno do usuário entram no fio.
  // Não altera execução de operações — só leitura + texto + bankerContext.
  useEffect(() => {
    const onBanker = (e: Event) => {
      const detail = (e as CustomEvent<{
        owner?: string;
        alerts?: Array<BankerEvent & { id: string; createdAt?: string }>;
      }>).detail;
      if (!detail?.alerts?.length) return;
      if (cacheOwner && detail.owner && detail.owner !== cacheOwner) return;
      setMessages((prev) => {
        const next = [...prev];
        for (const a of detail.alerts!) {
          const content = formatBankerMessage(a, locale);
          if (!content.trim()) continue;
          if (next.some((m) => m.id === a.id)) continue;
          const bankerContext = bankerContextFromEvent(a);
          next.push({
            id: a.id || genId(),
            role: "assistant",
            content,
            timestamp: new Date(),
            bankerContext,
          });
        }
        return next;
      });
    };
    const onPropose = (e: Event) => {
      const detail = (e as CustomEvent<ConfirmationData>).detail;
      if (!detail || detail.type !== "confirmation_required") return;
      // Só abre se não há operação em andamento; senão presentConfirmation enfileira.
      presentConfirmation(detail);
    };
    window.addEventListener("whaile-banker-alerts", onBanker);
    window.addEventListener("whaile-banker-propose", onPropose);
    return () => {
      window.removeEventListener("whaile-banker-alerts", onBanker);
      window.removeEventListener("whaile-banker-propose", onPropose);
    };
  }, [cacheOwner, setMessages, presentConfirmation]);

  return {
    lendingBriefPositions: earn.lendingPositions,
    messages,
    visibleMessages: olderMessages ?? messages,
    viewingOlderMessages: olderMessages !== null,
    hasOlderMessages: hasOlderMessages || historyWindowShifted.current,
    loadingOlderMessages,
    loadOlderMessages,
    showRecentMessages,
    isLoading,
    sendMessage,
    confirmationData,
    confirmOperation,
    beginExecution,
    cancelOperation,
    dismissConfirmation,

    initializeWelcome,
    clearMessages,
  };
}

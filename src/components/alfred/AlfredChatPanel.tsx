import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { ArrowUp, X, Loader2, Maximize2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { useAlfredVoiceInput } from "@/hooks/useAlfredVoiceInput";
import AITextLoading from "@/components/ui/ai-text-loading";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "@/components/alfred/AlfredConfirmationModal";
import { AlfredLiquidityDialog } from "@/components/alfred/AlfredLiquidityDialog";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { MessageResponse } from "@/components/ai-elements/message";
import { ResponseStream } from "@/components/ui/response-stream";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useAlfredModalExecution } from "@/hooks/useAlfredModalExecution";
import { BorderBeam } from "@/components/ui/border-beam";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { useBankerAgent, useBankerUnreadBadge } from "@/hooks/useBankerAgent";
import { ChatMarketCard } from "@/components/alfred/ChatMarketCard";
import { detectMarketFocus, detectChatVisual } from "@/services/alfred/marketFocus";
import { ChatVisualCard } from "@/components/alfred/ChatVisualCards";
import { useExchangeChat } from "@/hooks/useExchangeChat";
import { ExchangeChatCard } from "@/components/exchanges/ExchangeChatCard";
import { EXCHANGE_ACCOUNTS_ENABLED } from "@/config/featureFlags";
import { FinancialAgentToggle } from '@/components/alfred/FinancialAgentToggle';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { readUserMemory, subscribeUserMemory } from '@/services/alfred/userMemoryService';
import { BankerBriefing } from '@/components/alfred/BankerBriefing';
import { chatProductLabels } from '@/services/alfred/chatProductLabels';
import { readFinancialAgentEnabled, subscribeFinancialAgent } from '@/services/banker/financialAgentPref';
import { readColorMode, subscribeColorMode, type ColorMode } from '@/lib/theme/colorMode';

/** Espera a animação de abertura terminar no celular antes de abrir o teclado. */
const FOCUS_DELAY = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px)").matches ? 420 : 100;


export type AlfredChatSheetMode = "collapsed" | "half" | "full";
type SheetMode = AlfredChatSheetMode;

const HALF_HEIGHT =
  "min(52dvh, calc(100dvh - 9rem - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)))";
/** Full: edge-to-edge. Safe-area só no padding do header/composer — não encolher a altura
 * (senão sobra faixa vazia acima do mascote no iPhone). */
const FULL_HEIGHT = "100dvh";

/** Mensagens já lidas: parse de markdown uma vez só por conteúdo. */
const HistoryResponse = React.memo(({ content }: { content: string }) => (
  <MessageResponse className="min-w-0 max-w-full overflow-hidden break-words [overflow-wrap:anywhere] [&_a]:break-all [&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2">
    {chatProductLabels(content)}
  </MessageResponse>
));
HistoryResponse.displayName = "HistoryResponse";

/** Compare only presentation identities, without serializing chart/card payloads. */
function sameMessageCard(previous: React.ReactNode, next: React.ReactNode): boolean {
  if (previous === next) return true;
  if (!React.isValidElement(previous) || !React.isValidElement(next)) return false;
  if (previous.type !== next.type || previous.key !== next.key) return false;
  const a = previous.props as { symbol?: string; visual?: ReturnType<typeof detectChatVisual> };
  const b = next.props as typeof a;
  if (previous.type === ChatMarketCard) return a.symbol === b.symbol;
  if (previous.type !== ChatVisualCard || !a.visual || !b.visual) return false;
  if (a.visual.kind !== b.visual.kind) return false;
  if (a.visual.kind === 'simulation') return b.visual.kind === 'simulation' &&
    a.visual.request.amountBrl === b.visual.request.amountBrl && a.visual.request.months === b.visual.request.months &&
    a.visual.request.products.length === b.visual.request.products.length &&
    a.visual.request.products.every((product, i) => b.visual?.kind === 'simulation' && product === b.visual.request.products[i]);
  if (a.visual.kind === 'theme_basket') {
    return b.visual.kind === 'theme_basket' && a.visual.theme.id === b.visual.theme.id;
  }
  return a.visual.kind !== 'compare' || (b.visual.kind === 'compare' &&
    a.visual.symbols[0] === b.visual.symbols[0] && a.visual.symbols[1] === b.visual.symbols[1]);
}

export const ChatMessageRow = React.memo(function ChatMessageRow({ msg, children }: {
  msg: import('@/hooks/useAlfredChat').AlfredMessage;
  children?: React.ReactNode;
}) {
  const isUser = msg.role === "user";
  return (
            <div className={cn("chat-message-row flex min-w-0", isUser ? "justify-end" : "justify-start")}>
              <div className={cn("flex min-w-0 flex-col", isUser ? "max-w-[85%] items-end" : "max-w-[92%] items-start gap-3")}>
              <div
                className={cn(
                  "min-w-0 max-w-full overflow-hidden break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed md:text-sm",
                  isUser
                    ? "agentic-user-pill rounded-[22px] px-4 py-2.5 text-foreground"
                    : "agentic-agent-text px-0.5 py-0.5 text-foreground/95"
                )}
              >
                {msg.role === "assistant" ? (
                  <div className="min-w-0 max-w-full overflow-hidden">
                    {msg.isStreaming && !msg.content ? (
                      <AITextLoading />
                    ) : msg.isStreaming ? (
                      <ResponseStream textStream={msg.content || ""}>
                        {(text) => (
                          <MessageResponse
                            isAnimating
                            className="min-w-0 max-w-full overflow-hidden break-words [overflow-wrap:anywhere] [&_a]:break-all [&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2"
                          >
                            {chatProductLabels(text)}
                          </MessageResponse>
                        )}
                      </ResponseStream>
                    ) : (
                      <HistoryResponse content={msg.content || ""} />
                    )}
                    {msg.isStreaming && msg.isPreparingOperation && !!msg.content && (
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Preparando a operação
                      </div>
                    )}
                  </div>
                ) : (
                  <span>{msg.content}</span>
                )}
              </div>
              {children}
              </div>
            </div>
  );
}, (previous, next) => previous.msg === next.msg &&
  sameMessageCard(previous.children, next.children));

const SUGGESTION_CHIP_KEYS = [
  { labelKey: "chat.chipSwap", messageKey: "chat.chipSwap" },
  { labelKey: "chat.chipYield", messageKey: "chat.chipYield" },
  { labelKey: "chat.chipMarket", messageKey: "chat.chipMarket" },
  { labelKey: "chat.chipInvest", messageKey: "chat.chipInvest" },
] as const;

export interface AlfredChatPanelProps {
  /**
   * "inline": card expansível usado na Home.
   * "floating": sempre expandido, sem card próprio — o contêiner (bolha) cuida
   * do cabeçalho, minimizar e do posicionamento.
   */
  variant?: "inline" | "floating";
  className?: string;
  /** Chamado quando o chat quer ser aberto (evento alfred:open no modo flutuante). */
  onRequestOpen?: () => void;
  /** Home dock uses this to hide the Claude-style bottom nav while the sheet is open. */
  onSheetModeChange?: (mode: AlfredChatSheetMode) => void;
}

export const AlfredChatPanel: React.FC<AlfredChatPanelProps> = ({
  variant = "inline",
  className,
  onRequestOpen,
  onSheetModeChange,
}) => {
  const isFloating = variant === "floating";
  const reduceMotion = useReducedMotion();
  const [sheetMode, setSheetMode] = useState<SheetMode>("collapsed");
  const isExpanded = isFloating ? true : sheetMode !== "collapsed";

  React.useEffect(() => {
    if (isFloating) return;
    onSheetModeChange?.(sheetMode);
  }, [isFloating, onSheetModeChange, sheetMode]);

  const openSheet = useCallback((mode: SheetMode = "half") => {
    if (isFloating) {
      onRequestOpen?.();
      return;
    }
    setSheetMode(mode === "collapsed" ? "half" : mode);
  }, [isFloating, onRequestOpen]);
  const setIsExpanded = (v: boolean) => {
    if (isFloating) {
      if (v) onRequestOpen?.();
      return;
    }
    setSheetMode(v ? (sheetMode === "full" ? "full" : "half") : "collapsed");
  };
  const closeSheet = () => {
    if (isFloating) return;
    setSheetMode("collapsed");
  };

  const [inputValue, setInputValue] = useState("");
  const { user } = useAuth();
  const { t } = useLanguage();
  const askPlaceholder = t("chat.placeholder");
  const voice = useAlfredVoiceInput();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dragRef = useRef<{ startY: number; mode: SheetMode; moved: boolean } | null>(null);
  const suppressCollapsedClickRef = useRef(false);

  React.useEffect(() => {
    if (voice.error) toast.error(voice.error);
  }, [voice.error]);

  // Same tap-to-talk in collapsed + open chat. Never await start() — Web Speech must
  // begin in the click stack; awaiting also lets a second click stop an empty take.
  const toggleMic = (e?: React.SyntheticEvent) => {
    e?.stopPropagation();
    if (voice.isTranscribing) return;
    if (!isExpanded) openSheet("half");
    if (voice.isRecording) {
      void voice.stopAndTranscribe().then((text) => {
        if (!text) return;
        setInputValue((prev) => (prev ? `${prev.trim()} ${text}` : text));
        window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
      });
      return;
    }
    void voice.start();
  };

  const chatPreferences = React.useSyncExternalStore(subscribeUserMemory, () => readUserMemory(user?.id));
  const { address: briefingWallet, tokens: memoryTokens = [] } = useUnifiedWallet();
  const exchangeChat = useExchangeChat();

  const {
    lendingBriefPositions,
    messages,
    visibleMessages = messages,
    viewingOlderMessages, hasOlderMessages, loadingOlderMessages, loadOlderMessages, showRecentMessages,
    isLoading,
    sendMessage,
    confirmationData,
    confirmOperation,
    beginExecution,
    cancelOperation,
    dismissConfirmation,
    initializeWelcome,
  } = useAlfredChat();

  const { execute, isExecuting } = useAlfredOperationExecutor();
  const { isLoading: privyLoading } = useUnifiedWallet();

  const bankerOwner = user?.id ? `user:${user.id}` : briefingWallet ? `wallet:${briefingWallet}` : null;
  const financialAgentOn = React.useSyncExternalStore(
    subscribeFinancialAgent,
    () => readFinancialAgentEnabled(bankerOwner),
    () => true,
  );
  const colorMode = React.useSyncExternalStore(
    subscribeColorMode,
    readColorMode,
    (): ColorMode => "dark",
  );
  const bankerUnread = useBankerUnreadBadge(bankerOwner);
  useBankerAgent({ chatOpen: isExpanded, enabled: financialAgentOn });

  useEffect(() => {
    if (isExpanded) {
      const welcomeTimer = window.setTimeout(initializeWelcome, isFloating || reduceMotion ? 0 : 350);
      // iOS: focar só depois da animação de abertura, para o teclado não
      // recalcular o layout no meio da transição.
      const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), FOCUS_DELAY());
      return () => { window.clearTimeout(t); window.clearTimeout(welcomeTimer); };
    }
  }, [isExpanded, initializeWelcome, isFloating, reduceMotion]);


  // Launchers externos (barra compacta, atalhos) abrem o Whaile via evento
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const defer = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => { timers.delete(timer); callback(); }, delay);
      timers.add(timer);
    };
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      openSheet(detail.full ? "full" : "half");
      onRequestOpen?.();
      const msg: string | undefined = detail.message;
      const send: boolean = !!detail.send;
      if (msg) {
        if (send) {
          defer(() => sendMessage(msg), 50);
        } else {
          setInputValue(msg);
          defer(() => inputRef.current?.focus({ preventScroll: true }), FOCUS_DELAY());
        }
      }
    };
    window.addEventListener("alfred:open", handler as EventListener);
    return () => { window.removeEventListener("alfred:open", handler as EventListener); timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendMessage, onRequestOpen, openSheet]);

  // Só acompanha o final se o usuário já estiver perto dele (~80px).
  const stickToBottomRef = useRef(true);
  const userScrollingRef = useRef(false);
  const scrollFrameRef = useRef(0);
  const scrollIdleRef = useRef<ReturnType<typeof setTimeout>>();
  const coarsePointer = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches, []);
  const scrollIdleMs = coarsePointer ? 450 : 200;
  // Uma leitura de layout por quadro; mensagens antigas só carregam após a inércia parar.
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    userScrollingRef.current = true;
    if (!scrollFrameRef.current) el.classList.add("whaile-scroll-paused");
    if (!scrollFrameRef.current) scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = 0;
      const node = scrollRef.current;
      if (node) stickToBottomRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
    });
    if (scrollIdleRef.current) clearTimeout(scrollIdleRef.current);
    scrollIdleRef.current = setTimeout(() => {
      userScrollingRef.current = false;
      const node = scrollRef.current;
      if (!node) return;
      node.classList.remove("whaile-scroll-paused");
      if (node.scrollTop < 16 && !stickToBottomRef.current && hasOlderMessages && !loadingOlderMessages) void loadOlderMessages?.();
    }, scrollIdleMs);
  };
  useEffect(() => () => {
    cancelAnimationFrame(scrollFrameRef.current);
    if (scrollIdleRef.current) clearTimeout(scrollIdleRef.current);
  }, []);
  useEffect(() => {
    if (!isExpanded) return;
    document.documentElement.classList.add("whaile-chat-open");
    document.documentElement.dataset.whaileChatSheet = isFloating ? "full" : sheetMode;
    return () => {
      document.documentElement.classList.remove("whaile-chat-open");
      delete document.documentElement.dataset.whaileChatSheet;
    };
  }, [isExpanded, isFloating, sheetMode]);
  const lastMsg = messages[messages.length - 1];
  const lastIsUser = lastMsg?.role === "user";
  useEffect(() => {
    if (lastIsUser) stickToBottomRef.current = true;
  }, [messages.length, lastIsUser]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || viewingOlderMessages || !stickToBottomRef.current || userScrollingRef.current) return;
    const raf = requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, viewingOlderMessages]);

  useEffect(() => {
    if (isExpanded && scrollRef.current) {
      const frame = requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          stickToBottomRef.current = true;
        }
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isExpanded, sheetMode]);

  const syncComposerHeight = useCallback((el: HTMLTextAreaElement | null = inputRef.current) => {
    if (!el) return;
    // Empty field must stay exactly 44px: Safari reports inflated scrollHeight and
    // pushes the caret onto a second blank line under the placeholder.
    if (!el.value) {
      el.style.height = "44px";
      el.scrollTop = 0;
      return;
    }
    el.style.height = "44px";
    const next = Math.min(el.scrollHeight, 128);
    el.style.height = `${Math.max(44, next)}px`;
  }, []);

  useEffect(() => {
    syncComposerHeight();
  }, [inputValue, syncComposerHeight]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    // Explicit exchange requests use an isolated approval flow. All other messages keep their original path.
    if (!EXCHANGE_ACCOUNTS_ENABLED || !exchangeChat.handleMessage(inputValue)) sendMessage(inputValue);
    setInputValue("");
    requestAnimationFrame(() => syncComposerHeight());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isExpanded) openSheet("half");
      handleSend();
    }
  };

  const handleChipClick = (msg: string) => {
    if (!isExpanded) openSheet("half");
    sendMessage(msg);
  };

  const onHandlePointerDown = (e: React.PointerEvent) => {
    if (isFloating) return;
    dragRef.current = { startY: e.clientY, mode: sheetMode, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onHandlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = drag.startY - e.clientY;
    if (Math.abs(delta) > 12) drag.moved = true;
    if (drag.mode === "collapsed") {
      // Pill colapsado: puxar pra cima abre half, mais alto abre full.
      if (delta > 110) setSheetMode("full");
      else if (delta > 40) setSheetMode("half");
      return;
    }
    if (delta > 56) setSheetMode("full");
    else if (delta < -56 && drag.mode === "full") setSheetMode("half");
    else if (delta < -110) setSheetMode("collapsed");
  };
  const onHandlePointerUp = () => {
    const drag = dragRef.current;
    if (drag?.mode === "collapsed" && drag.moved) {
      // Evita o click do pill reabrir/resetar depois de um drag.
      suppressCollapsedClickRef.current = true;
      window.setTimeout(() => {
        suppressCollapsedClickRef.current = false;
      }, 280);
    }
    dragRef.current = null;
  };

  const openFromCollapsedClick = () => {
    if (suppressCollapsedClickRef.current) return;
    openSheet("half");
  };

  // Voz: usuário fala (STT) e pode ouvir a resposta do Whaile (TTS).
  const runAlfredExecution = useAlfredModalExecution({
    execute,
    confirmOperation,
    dismissConfirmation,
    beginExecution,
    logPrefix: isFloating ? "AlfredFloatingChat" : "HomeAlfredChat",
  });

  const handleConfirm = async () => {
    if (!confirmationData) return;
    await runAlfredExecution(confirmationData);
  };

  const hasUserMessages = messages.some((m) => m.role === "user");
  const { latestUserText, latestAssistant } = React.useMemo(() => {
    let latestUserText = '';
    let latestAssistant: typeof messages[number] | undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (!latestUserText && message.role === 'user') latestUserText = message.content;
      if (!latestAssistant && message.role === 'assistant') latestAssistant = message;
      if (latestUserText && latestAssistant) break;
    }
    return { latestUserText, latestAssistant };
  }, [messages]);
  const marketSymbol = React.useMemo(() =>
    latestAssistant && !latestAssistant.isStreaming && !confirmationData
      ? detectMarketFocus(latestUserText, latestAssistant.content || '') : null,
    [latestUserText, latestAssistant?.content, latestAssistant?.isStreaming, confirmationData]);
  const chatVisual = React.useMemo(() =>
    latestAssistant && !latestAssistant.isStreaming && !confirmationData
      ? detectChatVisual(latestUserText, latestAssistant.content || '') : null,
    [latestUserText, latestAssistant?.content, latestAssistant?.isStreaming, confirmationData]);

  const composerPlaceholder = privyLoading ? t("chat.loadingWallet") : askPlaceholder;
  // Native textarea placeholders are vertically centered by WebKit independently of
  // padding/line-height, which leaves the caret above/below the hint. Draw our own.
  const composer = (
    <div className="agentic-input-pill flex min-w-0 shrink-0 items-center gap-2 rounded-full px-2 py-1.5">
      <div className="relative min-w-0 flex-1">
        {!inputValue && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-3 right-20 top-3 overflow-hidden text-ellipsis whitespace-nowrap text-base leading-5 text-muted-foreground/70 md:text-sm"
          >
            {composerPlaceholder}
          </span>
        )}
        <Textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => !isExpanded && openSheet("half")}
          placeholder=""
          aria-label={composerPlaceholder}
          rows={1}
          enterKeyHint="send"
          className={cn(
            "block box-border h-11 min-h-[44px] max-h-32 w-full resize-none border-0 bg-transparent px-3 py-3 text-base leading-5 text-foreground shadow-none placeholder:text-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:text-sm",
            inputValue ? "overflow-y-auto" : "overflow-hidden",
          )}
          style={{ height: 44 }}
          disabled={isLoading || privyLoading}
        />
      </div>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className={cn(
          "h-11 w-11 shrink-0 rounded-full text-foreground/80 hover:bg-muted/50 hover:text-foreground md:h-10 md:w-10",
          voice.isRecording && "bg-destructive/15 text-destructive",
        )}
        onClick={(e) => toggleMic(e)}
        onPointerDown={(e) => e.stopPropagation()}
        disabled={isLoading || privyLoading || voice.isTranscribing}
        aria-label={voice.isRecording ? "Parar ditado" : "Falar"}
        aria-pressed={voice.isRecording}
      >
        {voice.isTranscribing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : voice.isRecording ? (
          <Square className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </Button>
      <button
        type="button"
        className={cn(
          "liquid-glass home-glass-pill mr-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-0 text-foreground md:h-10 md:w-10",
          "hover:bg-transparent hover:text-foreground focus-visible:outline-none focus-visible:ring-0",
          "disabled:pointer-events-none disabled:opacity-45",
        )}
        onClick={() => { if (!isExpanded) openSheet("half"); handleSend(); }}
        disabled={isLoading || privyLoading}
        aria-label={t("chat.send")}
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
      </button>
    </div>
  );

  const body = (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isFloating && isExpanded && sheetMode === "half" && (
        <div className="flex shrink-0 flex-col">
          <div
            className="flex cursor-grab touch-none items-center justify-center pb-1 pt-2 active:cursor-grabbing"
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onPointerCancel={onHandlePointerUp}
            aria-label="Arrastar o chat"
          >
            <span className="agentic-sheet-handle h-1 w-10 rounded-full" />
          </div>
          {/* Half: mascote à esquerda (maior); controles leves à direita. */}
          <div className="flex items-center justify-between px-1 pb-1.5">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
              {SHOW_WHAILE_MASCOT ? (
                <WhaileAvatar size={44} busy={isLoading} interactive={chatPreferences.eyeTracking !== false} />
              ) : (
                <span className="text-sm font-semibold text-foreground/80">W</span>
              )}
              {financialAgentOn && bankerUnread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white shadow-sm">
                  {bankerUnread > 9 ? "9+" : bankerUnread}
                </span>
              )}
            </span>
            <div className="flex min-w-0 items-center gap-0.5">
              <FinancialAgentToggle owner={bankerOwner} />
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full text-foreground/70"
                aria-label={t("chat.expand")}
                onClick={() => setSheetMode("full")}
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full text-foreground/80"
                aria-label={t("chat.close")}
                onClick={closeSheet}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
      {!isFloating && isExpanded && sheetMode === "full" && (
        /* Full: mascote à esquerda + X à direita; arraste no header reduz/fecha. */
        <div
          className="flex shrink-0 cursor-grab touch-none items-center justify-between px-1 pb-2 pt-[max(0.25rem,env(safe-area-inset-top,0px))] active:cursor-grabbing"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button, a, input, textarea")) return;
            onHandlePointerDown(e);
          }}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
        >
          <div className="flex min-w-0 items-center gap-2">
            {SHOW_WHAILE_MASCOT ? (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center" aria-hidden="true">
                <WhaileAvatar size={56} busy={isLoading} interactive={chatPreferences.eyeTracking !== false} />
              </span>
            ) : null}
            <FinancialAgentToggle owner={bankerOwner} />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0 rounded-full text-foreground/85"
            aria-label={t("chat.close")}
            onClick={closeSheet}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      )}

      {isExpanded && (
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onTouchStart={() => { userScrollingRef.current = true; }}
          onTouchEnd={handleScroll}
          style={{ WebkitOverflowScrolling: "touch", overscrollBehaviorY: "contain", contain: "paint" }}
          className={cn(
              "agentic-chat-scroller min-h-0 overflow-y-auto overflow-x-hidden px-3 py-2 space-y-5",
             isFloating ? "flex-1" : "flex-1 shrink"
          )}
        >
          {hasOlderMessages && <Button variant="ghost" size="sm" disabled={loadingOlderMessages} onClick={() => void loadOlderMessages?.()}>{loadingOlderMessages ? t("common.loading") : t("chat.earlier")}</Button>}
          {viewingOlderMessages && <Button variant="ghost" size="sm" onClick={showRecentMessages}>{t("common.back")}</Button>}
          {visibleMessages.map((msg) => (
            <ChatMessageRow key={msg.id} msg={msg}>
              {chatVisual && msg.id === latestAssistant?.id ? <ChatVisualCard visual={chatVisual} /> : marketSymbol && msg.id === latestAssistant?.id && <ChatMarketCard key={marketSymbol} symbol={marketSymbol} />}
            </ChatMessageRow>
          ))}
          {EXCHANGE_ACCOUNTS_ENABLED && exchangeChat.entries.map(entry => (
            <div key={entry.id} className="space-y-3">
              <div className="flex justify-end">
                <div className="agentic-user-pill max-w-[85%] rounded-[22px] px-4 py-2.5 text-[15px] text-foreground">{entry.prompt}</div>
              </div>
              <ExchangeChatCard entry={entry} onApprove={() => { void exchangeChat.approve(entry); }} onCancel={() => { void exchangeChat.cancel(entry); }} />
            </div>
          ))}
          {!viewingOlderMessages && financialAgentOn && (
            <BankerBriefing
              key={briefingWallet}
              wallet={briefingWallet}
              owner={user?.id}
              memory={chatPreferences}
              tokens={memoryTokens}
              positions={lendingBriefPositions}
              onExplore={() => handleChipClick('Compare cenários educativos para meu caixa ocioso, com riscos e liquidez, sem executar nenhuma operação.')}
            />
          )}
        </div>
      )}

      <div className={cn("shrink-0 px-1", isExpanded ? "pt-2" : "")}>
        {composer}
      </div>

      {!isFloating && isExpanded && (
        <p className="mt-0.5 py-1 text-center text-[10px] leading-normal text-muted-foreground/80">O whaile é uma IA e pode errar. Confira antes de confirmar.</p>
      )}

      {!hasUserMessages && !privyLoading && isExpanded && (
        <div className="mt-2 flex shrink-0 gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Perguntas rápidas">
          {SUGGESTION_CHIP_KEYS.map((chip) => (
            <Button
              key={chip.labelKey}
              onClick={() => handleChipClick(t(chip.messageKey))}
              variant="ghost"
              className="h-9 shrink-0 rounded-full border border-border bg-muted/60 px-3 text-xs text-foreground hover:bg-muted hover:text-foreground"
            >
              {t(chip.labelKey)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );

  const modals = (
    <>
      {/* Liquidez usa o modal completo (mesmo do fluxo manual) em modo read-only. */}
      {confirmationData && confirmationData.operation === "liquidez" ? (
        <AlfredLiquidityDialog
          key={confirmationData.id || `liq-${confirmationData.summary}`}
          data={confirmationData}
          onExecute={async (_data, txSignature) => {
            if (!txSignature) {
              await confirmOperation({ success: false, error: 'Assinatura da transação não encontrada.' });
              return;
            }
            await confirmOperation({ success: true, txSignature });
          }}
          onCancel={cancelOperation}
        />
      ) : (
        confirmationData && (
          <AlfredConfirmationModal
            key={confirmationData.id || `${confirmationData.operation || "op"}-${confirmationData.summary}`}
            data={confirmationData}
            onConfirm={handleConfirm}
            onCancel={cancelOperation}
            isExecuting={isExecuting}
          />
        )
      )}
    </>
  );

  if (isFloating) {
    return (
      <div className={cn("flex h-full min-h-0 flex-col p-3 pt-2", className)}>
        {body}
        {modals}
      </div>
    );
  }

  const heightForMode =
    sheetMode === "collapsed"
      ? "3.5rem"
      : sheetMode === "half"
        ? HALF_HEIGHT
        : FULL_HEIGHT;

  return (
    <>
      {/* Full only: blur contínuo. Half fica nítido pra carteira continuar usável em cima. */}
      {sheetMode === "full" && (
        <button
          type="button"
          aria-label={t("chat.close")}
          className="agentic-chat-backdrop agentic-chat-backdrop-full fixed inset-0 z-30"
          onClick={closeSheet}
        />
      )}
      <div className={cn("relative z-40 mx-auto mb-0 w-full", !isExpanded && "mb-4 max-w-[420px] lg:max-w-none", className)}>
        <BorderBeam
          size="sm"
          colorVariant="ocean"
          theme={colorMode === "light" ? "light" : "dark"}
          strength={0.6}
          brightness={1.15}
          saturation={1.1}
          hueRange={25}
          duration={3}
          borderRadius={sheetMode === "full" ? 0 : isExpanded ? 28 : 9999}
          active={!coarsePointer && !isExpanded}
        >
          <div
            className={cn(
              "agentic-chat-sheet w-full overflow-hidden",
              !reduceMotion && "agentic-sheet-motion",
              sheetMode === "full"
                ? "home-chat-expanded agentic-chat-sheet-full"
                : sheetMode === "half"
                  ? "home-chat-expanded agentic-chat-sheet-half rounded-t-[28px]"
                  : "home-inline-chat-input liquid-glass agentic-input-pill w-full rounded-full"
            )}
            style={{ height: heightForMode }}
          >
            {isExpanded ? (
              <div className="flex h-full min-h-0 flex-col px-3 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-0">
                {body}
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                aria-label={t("chat.expand")}
                onClick={openFromCollapsedClick}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openFromCollapsedClick();
                  }
                }}
                onPointerDown={onHandlePointerDown}
                onPointerMove={onHandlePointerMove}
                onPointerUp={onHandlePointerUp}
                onPointerCancel={onHandlePointerUp}
                className="flex h-full w-full cursor-grab touch-none items-center gap-3 pl-3 pr-2 active:cursor-grabbing"
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center md:hidden" aria-hidden="true">
                  {SHOW_WHAILE_MASCOT ? (
                    <WhaileAvatar size={44} busy={isLoading} interactive={chatPreferences.eyeTracking !== false} />
                  ) : null}
                  {financialAgentOn && bankerUnread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white shadow-sm">
                      {bankerUnread > 9 ? "9+" : bankerUnread}
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate pr-3 text-base text-muted-foreground md:text-sm">{askPlaceholder}</span>
                <button
                  type="button"
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground/80",
                    voice.isRecording && "bg-destructive/15 text-destructive",
                  )}
                  aria-label={voice.isRecording ? "Parar ditado" : "Falar"}
                  onClick={(e) => toggleMic(e)}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {voice.isTranscribing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : voice.isRecording ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}
          </div>
        </BorderBeam>
      </div>
      {modals}
    </>
  );
};

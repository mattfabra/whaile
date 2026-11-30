import React, { useState, useRef, useEffect, useMemo } from "react";
import { ArrowUp, X, Volume2, Loader2 } from "lucide-react";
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
import { useAlfredVoice } from "@/hooks/useAlfredVoice";
import { toast } from "sonner";
import { BorderBeam } from "@/components/ui/border-beam";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { ChatMarketCard } from "@/components/alfred/ChatMarketCard";
import { detectMarketFocus, detectChatVisual } from "@/services/alfred/marketFocus";
import { ChatVisualCard } from "@/components/alfred/ChatVisualCards";
import { useExchangeChat } from "@/hooks/useExchangeChat";
import { ExchangeChatCard } from "@/components/exchanges/ExchangeChatCard";
import { EXCHANGE_ACCOUNTS_ENABLED } from "@/config/featureFlags";
import { ChatMemoryOptions } from '@/components/alfred/ChatMemoryOptions';
import { useAuth } from '@/contexts/AuthContext';
import { readUserMemory, subscribeUserMemory } from '@/services/alfred/userMemoryService';
import { BankerBriefing } from '@/components/alfred/BankerBriefing';
import { chatProductLabels } from '@/services/alfred/chatProductLabels';

/** Espera a animação de abertura terminar no celular antes de abrir o teclado. */
const FOCUS_DELAY = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px)").matches ? 420 : 100;

/** Mensagens já lidas: parse de markdown uma vez só por conteúdo. */
const HistoryResponse = React.memo(({ content }: { content: string }) => (
  <MessageResponse className="[&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2">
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
  return a.visual.kind !== 'compare' || (b.visual.kind === 'compare' &&
    a.visual.symbols[0] === b.visual.symbols[0] && a.visual.symbols[1] === b.visual.symbols[1]);
}

export const ChatMessageRow = React.memo(function ChatMessageRow({ msg, speak, loading, speaking, children }: {
  msg: import('@/hooks/useAlfredChat').AlfredMessage;
  speak: (id: string, text: string) => void;
  loading: boolean;
  speaking: boolean;
  children?: React.ReactNode;
}) {
  return (
            <div className={cn("chat-message-row flex min-w-0", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div className="flex min-w-0 max-w-[90%] flex-col items-start">
              <div
                className={cn(
                  "min-w-0 max-w-full rounded-2xl px-3 py-2 text-sm break-words",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-muted text-foreground rounded-bl-md border border-border"
                )}
              >
                {msg.role === "assistant" ? (
                  <div className="max-w-none">
                    {msg.isStreaming && !msg.content ? (
                      <AITextLoading />
                    ) : msg.isStreaming ? (
                      <ResponseStream textStream={msg.content || ""}>
                        {(text) => (
                          <MessageResponse
                            isAnimating
                            className="[&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2"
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
                    {!msg.isStreaming && !!msg.content && (
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={() => speak(msg.id, chatProductLabels(msg.content))}
                        className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                        aria-label="Ouvir a resposta do Whaile"
                      >
                        {loading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Volume2 className={cn("h-3.5 w-3.5", speaking && "text-primary")} />
                        )}
                        {speaking ? "Parar" : "Ouvir"}
                      </Button>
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
}, (previous, next) => previous.msg === next.msg && previous.speak === next.speak && previous.loading === next.loading && previous.speaking === next.speaking &&
  sameMessageCard(previous.children, next.children));

const SUGGESTION_CHIPS = [
  { label: "Trocar SOL por USDC", message: "Quero trocar SOL por USDC" },
  { label: "Qual o melhor rendimento hoje?", message: "Qual o melhor rendimento hoje?" },
  { label: "Resumo do mercado", message: "Me dá um resumo do mercado" },
  { label: "Notícias do dia", message: "Quais as notícias do dia?" },
];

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
}

export const AlfredChatPanel: React.FC<AlfredChatPanelProps> = ({
  variant = "inline",
  className,
  onRequestOpen,
}) => {
  const isFloating = variant === "floating";
  const reduceMotion = useReducedMotion();
  const [isExpandedState, setIsExpandedState] = useState(false);
  const isExpanded = isFloating ? true : isExpandedState;
  const setIsExpanded = (v: boolean) => {
    if (isFloating) {
      if (v) onRequestOpen?.();
      return;
    }
    setIsExpandedState(v);
  };

  const [inputValue, setInputValue] = useState("");
  const { user } = useAuth();
  const chatPreferences = React.useSyncExternalStore(subscribeUserMemory, () => readUserMemory(user?.id));
  const { address: briefingWallet, tokens: memoryTokens = [] } = useUnifiedWallet();
  const exchangeChat = useExchangeChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
      setIsExpanded(true);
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
  }, [sendMessage, onRequestOpen]);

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
    return () => document.documentElement.classList.remove("whaile-chat-open");
  }, [isExpanded]);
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
  }, [isExpanded]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    // Explicit exchange requests use an isolated approval flow. All other messages keep their original path.
    if (!EXCHANGE_ACCOUNTS_ENABLED || !exchangeChat.handleMessage(inputValue)) sendMessage(inputValue);
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isExpanded) setIsExpanded(true);
      handleSend();
    }
  };

  const handleChipClick = (msg: string) => {
    if (!isExpanded) setIsExpanded(true);
    sendMessage(msg);
  };

  // Voz: usuário fala (STT) e pode ouvir a resposta do Whaile (TTS).
  const { speak, speakingId, loadingId } = useAlfredVoice();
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

  const body = (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isFloating && isExpanded && (
        <div className="flex shrink-0 items-center justify-between border-b border-border">
          <div className="flex min-w-0 items-center gap-2">
            <WhaileAvatar size={72} busy={isLoading} interactive={chatPreferences.eyeTracking !== false} />
            <ChatMemoryOptions owner={user?.id} tokens={memoryTokens} />
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Fechar chat" onClick={() => setIsExpanded(false)}>
            <X className="h-4 w-4" />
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
              "min-h-0 overflow-y-auto px-1 py-2 space-y-3",
             isFloating ? "flex-1" : "h-[min(62vh,580px)] shrink"
          )}
        >
          {hasOlderMessages && <Button variant="ghost" size="sm" disabled={loadingOlderMessages} onClick={() => void loadOlderMessages?.()}>{loadingOlderMessages ? "Carregando..." : "Mensagens anteriores"}</Button>}
          {viewingOlderMessages && <Button variant="ghost" size="sm" onClick={showRecentMessages}>Voltar às mensagens recentes</Button>}
          {visibleMessages.map((msg) => (
            <ChatMessageRow key={msg.id} msg={msg} speak={speak} loading={loadingId === msg.id} speaking={speakingId === msg.id}>
              {chatVisual && msg.id === latestAssistant?.id ? <ChatVisualCard visual={chatVisual} /> : marketSymbol && msg.id === latestAssistant?.id && <ChatMarketCard key={marketSymbol} symbol={marketSymbol} />}
            </ChatMessageRow>
          ))}
          {EXCHANGE_ACCOUNTS_ENABLED && exchangeChat.entries.map(entry => (
            <div key={entry.id} className="space-y-3">
              <div className="flex justify-end"><div className="max-w-[90%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{entry.prompt}</div></div>
              <ExchangeChatCard entry={entry} onApprove={() => { void exchangeChat.approve(entry); }} onCancel={() => { void exchangeChat.cancel(entry); }} />
            </div>
          ))}
          {!viewingOlderMessages && <BankerBriefing key={briefingWallet} wallet={briefingWallet} owner={user?.id} memory={chatPreferences} tokens={memoryTokens} positions={lendingBriefPositions} onExplore={() => handleChipClick('Compare cenários educativos para meu caixa ocioso, com riscos e liquidez, sem executar nenhuma operação.')} />}
        </div>
      )}

      <div className="flex min-w-0 shrink-0 items-end gap-1 rounded-2xl border border-border bg-muted/50 p-1">
        <Textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => !isExpanded && setIsExpanded(true)}
          placeholder={
            privyLoading
              ? "Carregando sua carteira..."
              : "Fale com o Whaile..."
          }
          rows={1}
          className={cn("min-w-0 max-h-32 flex-1 resize-none border-0 bg-transparent px-3 text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 md:min-h-[48px] md:py-2.5 md:text-sm", isFloating ? "min-h-[48px] py-2.5" : "min-h-14 py-3.5")}
          disabled={isLoading || privyLoading}
        />
        <Button size="icon" className="mb-1 mr-1 h-8 w-8 shrink-0 rounded-full" onClick={() => { if (!isExpanded) setIsExpanded(true); handleSend(); }} disabled={isLoading || privyLoading} aria-label="Enviar">
          <ArrowUp className="h-4 w-4" />
        </Button>
      </div>

      {!isFloating && isExpanded && (
        <p className="mt-0.5 py-0.5 text-center text-[10px] leading-normal text-muted-foreground">O whaile é uma IA e pode errar. Confira antes de confirmar.</p>
      )}

      {!hasUserMessages && !privyLoading && (
        <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Perguntas rápidas">
          {SUGGESTION_CHIPS.map((chip) => (
            <Button
              key={chip.label}
              onClick={() => handleChipClick(chip.message)}
              variant="ghost"
              className="h-9 shrink-0 rounded-full border border-primary/20 bg-primary/10 px-3 text-xs text-primary hover:bg-primary/20 hover:text-primary"
            >
              {chip.label}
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
          onExecute={async () => {
            await confirmOperation({ success: true });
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

  return (
    <>
      <div className={cn("mb-4 mx-auto w-full", !isExpanded && "max-w-[420px] lg:max-w-none", className)}>
        <BorderBeam
          size="sm"
          colorVariant="ocean"
          theme="dark"
          strength={0.6}
          brightness={1.15}
          saturation={1.1}
          hueRange={25}
          duration={3}
          borderRadius={isExpanded ? 12 : 9999}
          active={!coarsePointer && !isExpanded}
        >
          <div className={cn(
            "w-full overflow-hidden transition-[height] duration-[350ms] ease-out motion-reduce:transition-none",
            isExpanded
              ? "home-chat-expanded h-[min(calc(42dvh+210px),calc(100dvh-5.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)))] rounded-xl border border-primary/20 bg-card shadow-lg"
              : "home-inline-chat-input h-14 md:h-12 rounded-2xl border border-input bg-muted/50"
          )}>
            {isExpanded ? (
              <div className="flex h-full min-h-0 flex-col p-3 animate-in fade-in duration-200 motion-reduce:animate-none [animation-delay:350ms] [animation-fill-mode:both] motion-reduce:[animation-delay:0ms]">
                {body}
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                aria-label="Abrir chat do Whaile"
                onClick={() => setIsExpanded(true)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setIsExpanded(true); } }}
                className="flex h-full w-full cursor-text items-center gap-3 pl-3 pr-2 hover:border-primary/40"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center md:hidden" aria-hidden="true">
                  <WhaileAvatar size={40} busy={isLoading} interactive={chatPreferences.eyeTracking !== false} />
                </span>
                <span className="min-w-0 flex-1 truncate text-base text-muted-foreground md:text-sm">Fale com o Whaile...</span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground md:h-8 md:w-8"><ArrowUp className="h-5 w-5 md:h-4 md:w-4" /></span>
              </div>
            )}
          </div>
        </BorderBeam>
      </div>
      {modals}
    </>
  );
};

import React, { useState, useRef, useEffect } from "react";
import { Send, X, Mic, Square, Volume2, Loader2, AudioLines, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAiEngine, setAiEngine, AI_ENGINE_EVENT, type AiEngine } from "@/services/alfred/aiEngine";
import { Textarea } from "@/components/ui/textarea";

import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "@/components/alfred/AlfredConfirmationModal";
import { AlfredLiquidityDialog } from "@/components/alfred/AlfredLiquidityDialog";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { MessageResponse } from "@/components/ai-elements/message";
import { ResponseStream } from "@/components/ui/response-stream";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useAlfredModalExecution } from "@/hooks/useAlfredModalExecution";
import { useAlfredVoice } from "@/hooks/useAlfredVoice";
import { useAlfredVoiceInput } from "@/hooks/useAlfredVoiceInput";
import { toast } from "sonner";
import { BorderBeam } from "@/components/ui/border-beam";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";

const SUGGESTION_CHIPS = [
  { label: "Meu rendimento", message: "Como está meu rendimento?" },
  { label: "Trocar moedas", message: "Quero trocar moedas" },
  { label: "Quero investir", message: "Quero investir" },
  { label: "Fazer staking", message: "Quero fazer staking" },
  {
    label: "Aprender sobre DeFi",
    message:
      "Me explica de forma bem curta e simples, como se eu fosse iniciante, o que é DeFi, staking e como dá pra ganhar rendimentos com cripto",
  },
  {
    label: "Produtos Whaile",
    message: "Me explica de forma bem curta e simples quais são os produtos da Whaile",
  },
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
  const [aiEngine, setAiEngineState] = useState<AiEngine>(() => getAiEngine());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handler = (e: Event) => setAiEngineState((e as CustomEvent).detail?.engine ?? getAiEngine());
    window.addEventListener(AI_ENGINE_EVENT, handler as EventListener);
    return () => window.removeEventListener(AI_ENGINE_EVENT, handler as EventListener);
  }, []);

  const toggleAiEngine = () => {
    const next: AiEngine = aiEngine === "claude" ? "openai" : "claude";
    setAiEngine(next);
    setAiEngineState(next);
    toast(
      next === "claude"
        ? "Motor Claude ativado (teste): operações viram só prévia, nada é executado."
        : "Motor padrão ativado."
    );
  };

  const {
    messages,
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
      initializeWelcome();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isExpanded, initializeWelcome]);


  // Launchers externos (barra compacta, atalhos) abrem o Whaile via evento
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setIsExpanded(true);
      onRequestOpen?.();
      const msg: string | undefined = detail.message;
      const send: boolean = !!detail.send;
      if (msg) {
        if (send) {
          setTimeout(() => sendMessage(msg), 50);
        } else {
          setInputValue(msg);
          setTimeout(() => inputRef.current?.focus(), 100);
        }
      }
    };
    window.addEventListener("alfred:open", handler as EventListener);
    return () => window.removeEventListener("alfred:open", handler as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendMessage, onRequestOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isExpanded && scrollRef.current) {
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      });
    }
  }, [isExpanded]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    sendMessage(inputValue);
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
  const voiceInput = useAlfredVoiceInput();

  const handleMicClick = async () => {
    if (!isExpanded) setIsExpanded(true);
    if (voiceInput.isRecording) {
      const text = await voiceInput.stopAndTranscribe();
      if (text) {
        sendMessage(text);
      } else {
        toast.error("Não consegui entender o áudio. Tente falar novamente.");
      }
      return;
    }
    await voiceInput.start();
  };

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

  const body = (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isFloating && isExpanded && (
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
          <div className="flex min-w-0 items-center gap-2">
            <WhaileAvatar size={72} busy={isLoading} activityKey={inputValue} />
            <span className="text-base font-semibold leading-tight text-foreground">
              Whaile, seu co-piloto financeiro
            </span>
            {aiEngine === "claude" && (
              <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                Claude · teste
              </span>
            )}
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Fechar chat" onClick={() => setIsExpanded(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {isExpanded && (
        <div
          ref={scrollRef}
          className={cn(
             "min-h-0 overflow-y-auto px-1 py-2 space-y-3 mb-2",
             isFloating ? "flex-1" : "h-[min(42vh,420px)] shrink"
          )}
        >
          {messages.map((msg) => (
            <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-muted text-foreground rounded-bl-md border border-border"
                )}
              >
                {msg.role === "assistant" ? (
                  <div className="max-w-none">
                    {msg.isStreaming ? (
                      <ResponseStream textStream={msg.content || ""}>
                        {(text) => (
                          <MessageResponse
                            isAnimating
                            className="[&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2"
                          >
                            {text}
                          </MessageResponse>
                        )}
                      </ResponseStream>
                    ) : (
                      <MessageResponse className="[&_p]:my-0 [&_p+p]:mt-3 [&_ul]:my-3 [&_ol]:my-3 [&_li]:my-2">
                        {msg.content || ""}
                      </MessageResponse>
                    )}
                    {msg.isStreaming && (
                      <span className="inline-flex gap-1 ml-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                      </span>
                    )}
                    {!msg.isStreaming && !!msg.content && (
                      <button
                        type="button"
                        onClick={() => speak(msg.id, msg.content)}
                        className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                        aria-label="Ouvir a resposta da Whaile"
                      >
                        {loadingId === msg.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Volume2 className={cn("h-3.5 w-3.5", speakingId === msg.id && "text-primary")} />
                        )}
                        {speakingId === msg.id ? "Parar" : "Ouvir"}
                      </button>
                    )}
                  </div>
                ) : (
                  <span>{msg.content}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="relative shrink-0 rounded-lg border border-input bg-muted/50 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
        <Textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            window.dispatchEvent(new CustomEvent("whaile:typing"));
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => !isExpanded && setIsExpanded(true)}
          placeholder={
            voiceInput.isRecording
              ? "Gravando... toque no quadrado para enviar"
              : voiceInput.isTranscribing
              ? "Transcrevendo seu áudio..."
              : privyLoading
              ? "Carregando sua carteira..."
              : "Fale com o Whaile..."
          }
          rows={3}
          className="min-h-[96px] max-h-40 resize-none border-0 bg-transparent pb-12 pr-40 text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 md:text-sm"
          disabled={isLoading || privyLoading || voiceInput.isRecording || voiceInput.isTranscribing}
        />
        <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
          <Button
            size="icon"
            variant="ghost"
            className={cn("h-8 w-8 shrink-0", aiEngine === "claude" && "text-primary bg-primary/10")}
            onClick={toggleAiEngine}
            aria-label={aiEngine === "claude" ? "Voltar ao motor padrão" : "Testar motor Claude (operações só em prévia)"}
            title={aiEngine === "claude" ? "Claude ativo (teste) — tocar para voltar ao padrão" : "Testar motor Claude (dry-run)"}
          >
            <FlaskConical className="h-4 w-4" />
          </Button>
          <Button size="icon" variant={voiceInput.isRecording ? "destructive" : "ghost"} className="h-8 w-8 shrink-0" onClick={handleMicClick} disabled={isLoading || privyLoading || voiceInput.isTranscribing} aria-label={voiceInput.isRecording ? "Parar gravação e enviar" : "Falar com o Whaile"}>
            {voiceInput.isTranscribing ? <Loader2 className="h-4 w-4 animate-spin" /> : voiceInput.isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => window.dispatchEvent(new CustomEvent("alfred:voice-mode", { detail: { open: true } }))} aria-label="Conversar por voz com o Whaile" title="Conversar por voz">
            <AudioLines className="h-4 w-4" />
          </Button>
          <Button size="icon" className="h-8 w-8 shrink-0" onClick={() => { if (!isExpanded) setIsExpanded(true); handleSend(); }} disabled={isLoading || privyLoading} aria-label="Enviar">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isExpanded && !hasUserMessages && !privyLoading && !isFloating && (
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

  const layoutId = "alfred-inline-chat";

  return (
    <>
      {!isExpanded ? (
        <div className={cn("mb-4 mx-auto w-full max-w-[420px] lg:max-w-none", className)}>
          <BorderBeam
            size="sm"
            colorVariant="ocean"
            theme="dark"
            strength={0.6}
            brightness={1.15}
            saturation={1.1}
            hueRange={25}
            duration={3}
            borderRadius={9999}
          >
            <motion.div
              layoutId={layoutId}
              onClick={() => setIsExpanded(true)}
              transition={{ type: "spring", bounce: 0.25, duration: 0.45 }}
              className="w-full cursor-text rounded-full border border-border bg-card px-4 h-12 flex items-center gap-2 hover:border-primary/40 transition-colors"
            >
              <motion.span
                layoutId={`${layoutId}-placeholder`}
                className="flex-1 text-sm text-muted-foreground truncate"
              >
                Fale com o Whaile...
              </motion.span>
              <Send className="h-4 w-4 text-primary shrink-0" />
            </motion.div>
          </BorderBeam>

        </div>
      ) : (
        <div className={cn("mb-4", className)}>
          <BorderBeam
            size="sm"
            colorVariant="ocean"
            theme="dark"
            strength={0.6}
            brightness={1.15}
            saturation={1.1}
            hueRange={25}
            duration={3}
            borderRadius={12}
          >
            <motion.div
              layoutId={layoutId}
              transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              className="flex max-h-[calc(100dvh-3.5rem)] flex-col overflow-hidden rounded-xl border border-primary/20 bg-card p-3 shadow-lg"
            >
              {body}
            </motion.div>
          </BorderBeam>
        </div>
      )}

      {modals}
    </>
  );
};


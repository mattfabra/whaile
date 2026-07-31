import React, { useState, useRef, useEffect } from "react";
import { Send, X, ChevronUp, Mic, Square, Volume2, Loader2, AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "./AlfredConfirmationModal";
import { AlfredLiquidityDialog } from "./AlfredLiquidityDialog";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useAlfredModalExecution } from "@/hooks/useAlfredModalExecution";
import { useAlfredVoice } from "@/hooks/useAlfredVoice";
import { useAlfredVoiceInput } from "@/hooks/useAlfredVoiceInput";
import { toast } from "sonner";


const SUGGESTION_CHIPS = [
  { label: "📊 Ver meu portfólio", message: "Me mostra meu portfólio" },
  { label: "💰 Meu rendimento", message: "Como está meu rendimento?" },
  { label: "🔄 Trocar moedas", message: "Quero trocar moedas" },
  { label: "📈 Quero investir", message: "Quero investir" },
  { label: "❓ Produtos", message: "Me explica os produtos da Whaile" },
];

export function AlfredChat() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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


  // Initialize welcome on expand
  useEffect(() => {
    if (isExpanded) {
      initializeWelcome();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isExpanded, initializeWelcome]);

  // Allow external launchers (e.g., Home compact bar) to open Alfred and optionally send a message
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setIsExpanded(true);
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
    window.addEventListener('alfred:open', handler as EventListener);
    return () => window.removeEventListener('alfred:open', handler as EventListener);
  }, [sendMessage]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    sendMessage(inputValue);
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChipClick = (msg: string) => {
    sendMessage(msg);
  };

  // Voz: usuário fala (STT) e pode ouvir a resposta do Alfred (TTS).
  const { speak, speakingId, loadingId } = useAlfredVoice();
  const voiceInput = useAlfredVoiceInput();

  const handleMicClick = async () => {
    if (!isExpanded) setIsExpanded(true);
    if (voiceInput.isRecording) {
      const text = await voiceInput.stopAndTranscribe();
      if (text) sendMessage(text);
      else toast.error("Não consegui entender o áudio. Tente falar novamente.");
      return;
    }
    await voiceInput.start();
  };


  const runAlfredExecution = useAlfredModalExecution({
    execute,
    confirmOperation,
    dismissConfirmation,
    beginExecution,
    logPrefix: "AlfredChat",
  });

  const handleConfirm = async () => {
    if (!confirmationData) return;
    await runAlfredExecution(confirmationData);
  };

  const hasUserMessages = messages.some((m) => m.role === "user");

  return (
    <>
      {/* Fixed bottom bar */}
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out",
          "bg-background/80 backdrop-blur-xl border-t border-border",
          isExpanded ? "h-[380px]" : "h-[60px]"
        )}
      >
        {/* Expanded header */}
        {isExpanded && (
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-lg">🐳</span>
              <span className="text-sm font-semibold text-foreground">
                Alfred — Seu Assistente Financeiro
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsExpanded(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Messages area */}
        {isExpanded && (
          <div
            ref={scrollRef}
            className="h-[250px] overflow-y-auto px-4 py-2 space-y-3"
          >
            {/* Suggestion chips when no user messages and Privy is ready */}
            {!hasUserMessages && !privyLoading && (
              <div className="flex flex-wrap gap-2 py-2">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleChipClick(chip.message)}
                    className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Messages */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted text-foreground rounded-bl-md border border-border"
                  )}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0">
                      <ReactMarkdown>{msg.content || ""}</ReactMarkdown>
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
                          aria-label="Ouvir a resposta do Alfred"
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

        {/* Input bar */}
        <div
          className={cn(
            "flex items-center gap-2 px-4",
            isExpanded ? "py-2 border-t border-border" : "py-2.5"
          )}
        >
          {!isExpanded && (
            <button
              onClick={() => setIsExpanded(true)}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
            >
              <span className="text-lg">🐳</span>
              <ChevronUp className="h-3 w-3" />
            </button>
          )}

          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => !isExpanded && setIsExpanded(true)}
            placeholder={
              voiceInput.isRecording
                ? "Gravando... toque no quadrado para enviar"
                : voiceInput.isTranscribing
                ? "Transcrevendo seu áudio..."
                : privyLoading
                ? "Carregando sua carteira..."
                : "Pergunte ao Alfred ou diga o que quer fazer..."
            }
            className="flex-1 h-9 text-base md:text-sm bg-muted/50 border-border"
            disabled={isLoading || privyLoading || voiceInput.isRecording || voiceInput.isTranscribing}
          />

          <Button
            size="icon"
            variant={voiceInput.isRecording ? "destructive" : "outline"}
            className="h-9 w-9 shrink-0"
            onClick={handleMicClick}
            disabled={isLoading || privyLoading || voiceInput.isTranscribing}
            aria-label={voiceInput.isRecording ? "Parar gravação e enviar" : "Falar com o Alfred"}
          >
            {voiceInput.isTranscribing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : voiceInput.isRecording ? (
              <Square className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="h-9 w-9 shrink-0"
            onClick={() => window.dispatchEvent(new CustomEvent("alfred:voice-mode", { detail: { open: true } }))}
            aria-label="Conversar por voz com o Alfred"
            title="Conversar por voz"
          >
            <AudioLines className="h-4 w-4" />
          </Button>



          <Button
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading || privyLoading}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Liquidez: usa o modal completo da tela manual em modo read-only,
          prenchido com o que o Alfred coletou. Demais ops continuam usando
          o modal genérico de confirmação. */}
      {confirmationData && confirmationData.operation === 'liquidez' ? (
        <AlfredLiquidityDialog
          key={confirmationData.id || `liq-${confirmationData.summary}`}
          data={confirmationData}
          // Liquidity modal runs execution internally (useMeteoraZapIn) so it
          // can show the swap-A / swap-B / add-liquidity progress. On success
          // we only need to emit the chat comprovante.
          onExecute={async () => { await confirmOperation({ success: true }); }}
          onCancel={cancelOperation}
        />
      ) : confirmationData && (
        <AlfredConfirmationModal
          key={confirmationData.id || `${confirmationData.operation || 'op'}-${confirmationData.summary}`}
          data={confirmationData}
          onConfirm={handleConfirm}
          onCancel={cancelOperation}
          isExecuting={isExecuting}
        />
      )}
    </>
  );
}

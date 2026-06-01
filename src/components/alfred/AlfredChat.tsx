import React, { useState, useRef, useEffect } from "react";
import { Send, X, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "./AlfredConfirmationModal";
import { AlfredLiquidityDialog } from "./AlfredLiquidityDialog";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTransactionToast } from "@/hooks/useTransactionToast";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";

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
    cancelOperation,
    dismissConfirmation,
    initializeWelcome,
  } = useAlfredChat();

  const { execute, isExecuting } = useAlfredOperationExecutor();
  const txToast = useTransactionToast();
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

  const handleConfirm = async () => {
    if (!confirmationData) return;

    // Pre-generate a stable, operation-local toast id (UUID) so it can never
    // collide with ids from prior sequential operations.
    const progressToastId: string | number =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let capturedSignature: string | undefined;
    let toastResolved = false;
    let toastStarted = false;

    // Snapshot the confirmation BEFORE dismissing, so confirmOperation()
    // can still generate the extrato after the modal is gone.
    const snapshot = confirmationData;

    // Start the progress toast and close the Whaile modal IMMEDIATELY.
    // The Privy signing modal opens next; progress is conveyed via toasts.
    // This is the universal "close on confirm" behavior the user expects for
    // ALL operations (swap, staking, liquidez, renda real, emprestar) — both
    // open and resgate — regardless of whether the underlying executor wires
    // up onSignatureSent (which not all do).
    txToast.start('Enviando à rede Solana', progressToastId);
    toastStarted = true;
    dismissConfirmation();

    const handleSignatureSent = (sig: string) => {
      console.log(`✍️ [AlfredChat] Signature received (${sig.slice(0, 8)}…)`);
      capturedSignature = sig;
    };

    try {
      const result = await execute(snapshot, { onSignatureSent: handleSignatureSent });
      await confirmOperation(result);

      const sigToShow = result.txSignature || capturedSignature;
      const isTimeoutError = !result.success && /demorou|timeout|confirmação/i.test(result.error || '');

      if (result.success) {
        txToast.confirm(progressToastId, sigToShow, 'Operação concluída');
        toastResolved = true;
      } else if (isTimeoutError && sigToShow) {
        txToast.confirm(progressToastId, sigToShow, 'Enviada — confirmação pendente');
        toastResolved = true;
      } else {
        txToast.fail(progressToastId, result.error || 'Operação falhou');
        toastResolved = true;
      }
    } catch (err: any) {
      console.error('[AlfredChat] handleConfirm unexpected error:', err);
      txToast.fail(progressToastId, err?.message || 'Erro inesperado');
      toastResolved = true;
    } finally {
      // Safety net: never leave the "Enviando à rede Solana..." toast hanging.
      if (toastStarted && !toastResolved) {
        txToast.dismiss(progressToastId);
      }
    }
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
            placeholder={privyLoading ? "Carregando sua carteira..." : "Pergunte ao Alfred ou diga o que quer fazer..."}
            className="flex-1 h-9 text-base md:text-sm bg-muted/50 border-border"
            disabled={isLoading || privyLoading}
          />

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
          onConfirm={async (result) => {
            await confirmOperation(result);
            dismissConfirmation();
          }}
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

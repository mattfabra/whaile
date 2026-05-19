import React, { useState, useRef, useEffect } from "react";
import { Send, X, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "./AlfredConfirmationModal";
import { LiquidityZapInDialog } from "@/components/earn/LiquidityZapInDialog";
import {
  getLiquidityPoolsSkeleton,
  LiquidityPoolKey,
  LiquidityPoolInfo,
  LIQUIDITY_POOL_KEYS,
} from "@/services/solana/meteoraLiquidity";
import { ZapSourceToken } from "@/services/solana/meteoraZapIn";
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
  const liquiditySucceededRef = useRef(false);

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

  // ─── Liquidity intent: reuse the rich Earn dialog instead of generic confirm modal ───
  const liquidityIntent = React.useMemo(() => {
    if (!confirmationData) return null;
    const op = (confirmationData.operation || '').toLowerCase();
    if (op !== 'liquidez' && op !== 'add_liquidity' && op !== 'adicionar_liquidez') return null;

    const d: any = confirmationData.details || {};
    const haystack = `${JSON.stringify(d).toLowerCase()} ${(confirmationData.summary || '').toLowerCase()}`;

    const raw = String(d.poolKey || d.pool || d.par || '').trim();
    const norm = raw.replace(/btc/i, 'Bitcoin').replace(/eth/i, 'Ethereum').replace(/\s+/g, '').toUpperCase();
    const m = haystack.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol|btc\/usdc|btc\/sol|eth\/usdc|eth\/sol)/i);
    const candidate = (norm || (m ? m[1] : ''))
      .replace(/BTC/i, 'Bitcoin').replace(/ETH/i, 'Ethereum').toUpperCase()
      .replace('BITCOIN', 'Bitcoin').replace('ETHEREUM', 'Ethereum');
    const poolKey = (LIQUIDITY_POOL_KEYS.includes(candidate as LiquidityPoolKey) ? candidate : 'SOL/USDC') as LiquidityPoolKey;
    const pool: LiquidityPoolInfo | null =
      getLiquidityPoolsSkeleton().find((p) => p.key === poolKey) || null;

    const sourceRaw = String(d.sourceToken || d.source || d.pagarCom || d.payWith || '').toUpperCase().trim();
    let initialSource: ZapSourceToken | undefined;
    if (sourceRaw === 'SOL' || sourceRaw === 'USDC' || sourceRaw === 'USDT') initialSource = sourceRaw;

    const parseNum = (v: any) => {
      const s = String(v ?? '').replace(',', '.').match(/-?\d+(?:\.\d+)?/);
      return s ? parseFloat(s[0]) : 0;
    };
    const initialSourceAmount = parseNum(d.amountToken ?? d.amount ?? confirmationData.amount);
    const initialBrlAmount =
      d.brl || d.amountBrl || d.valorReais ? String(d.brl ?? d.amountBrl ?? d.valorReais) : undefined;

    return { pool, initialSource, initialSourceAmount: initialSourceAmount || undefined, initialBrlAmount };
  }, [confirmationData]);

  const isLiquidityFlow = !!liquidityIntent && !!liquidityIntent.pool;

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

    const handleSignatureSent = (sig: string) => {
      console.log(`✍️ [AlfredChat] Signature received (${sig.slice(0, 8)}…), dismissing modal.`);
      capturedSignature = sig;
      txToast.start('Enviando à rede Solana', progressToastId);
      toastStarted = true;
      dismissConfirmation();
    };

    try {
      const result = await execute(confirmationData, { onSignatureSent: handleSignatureSent });
      await confirmOperation(result);

      const sigToShow = result.txSignature || capturedSignature;
      const isTimeoutError = !result.success && /demorou|timeout|confirmação/i.test(result.error || '');

      if (result.success) {
        if (toastStarted) {
          txToast.confirm(progressToastId, sigToShow, 'Operação concluída');
          toastResolved = true;
        } else {
          toast.success('Operação realizada com sucesso! ✅');
        }
      } else if (isTimeoutError && sigToShow) {
        if (toastStarted) {
          txToast.confirm(progressToastId, sigToShow, 'Enviada — confirmação pendente');
          toastResolved = true;
        } else {
          toast.success('Transação enviada — confirmação pendente. Verifique no Solscan.');
        }
      } else {
        if (toastStarted) {
          txToast.fail(progressToastId, result.error || 'Operação falhou');
          toastResolved = true;
        } else {
          toast.error(result.error || 'Operação falhou');
        }
      }
    } catch (err: any) {
      console.error('[AlfredChat] handleConfirm unexpected error:', err);
      if (toastStarted) {
        txToast.fail(progressToastId, err?.message || 'Erro inesperado');
        toastResolved = true;
      } else {
        toast.error(err?.message || 'Erro inesperado');
      }
    } finally {
      // Safety net: never leave the "Enviando à rede Solana..." toast (duration: Infinity) hanging.
      if (toastStarted && !toastResolved) {
        txToast.dismiss(progressToastId);
      }
      dismissConfirmation();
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

      {/* Confirmation modal — Liquidity uses the rich Earn dialog; everything else uses Alfred's generic confirm */}
      {confirmationData && isLiquidityFlow && liquidityIntent && (
        <LiquidityZapInDialog
          key={confirmationData.id || `liq-${confirmationData.summary}`}
          open={true}
          pool={liquidityIntent.pool}
          initialSource={liquidityIntent.initialSource}
          initialSourceAmount={liquidityIntent.initialSourceAmount}
          initialBrlAmount={liquidityIntent.initialBrlAmount}
          onClose={() => {
            // If success already fired, the dialog also calls onClose right after — skip cancel msg.
            if (liquiditySucceededRef.current) {
              liquiditySucceededRef.current = false;
              return;
            }
            cancelOperation();
          }}
          onSuccess={() => {
            liquiditySucceededRef.current = true;
            // Dialog handled signing + its own toast; just record extrato in chat.
            void confirmOperation({ success: true });
          }}
        />
      )}
      {confirmationData && !isLiquidityFlow && (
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

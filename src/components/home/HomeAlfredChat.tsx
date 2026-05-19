import React, { useState, useRef, useEffect } from "react";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { AlfredConfirmationModal } from "@/components/alfred/AlfredConfirmationModal";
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
  { label: "💰 Meu rendimento", message: "Como está meu rendimento?" },
  { label: "🔄 Trocar moedas", message: "Quero trocar moedas" },
  { label: "📈 Quero investir", message: "Quero investir" },
  { label: "🪙 Fazer staking", message: "Quero fazer staking" },
  { label: "📚 Me ensine sobre...", message: "Me ensine sobre DeFi, staking e como ganhar rendimentos com cripto" },
  { label: "❓ Produtos", message: "Me explica os produtos da Whaile" },
];

export const HomeAlfredChat: React.FC = () => {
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

  const liquidityIntent = React.useMemo(() => {
    if (!confirmationData) return null;
    const op = (confirmationData.operation || "").toLowerCase();
    if (op !== "liquidez" && op !== "add_liquidity" && op !== "adicionar_liquidez") return null;
    const d: any = confirmationData.details || {};
    const haystack = `${JSON.stringify(d).toLowerCase()} ${(confirmationData.summary || "").toLowerCase()}`;
    const raw = String(d.poolKey || d.pool || d.par || "").trim();
    const norm = raw.replace(/btc/i, "Bitcoin").replace(/eth/i, "Ethereum").replace(/\s+/g, "").toUpperCase();
    const m = haystack.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol|btc\/usdc|btc\/sol|eth\/usdc|eth\/sol)/i);
    const candidate = (norm || (m ? m[1] : ""))
      .replace(/BTC/i, "Bitcoin").replace(/ETH/i, "Ethereum").toUpperCase()
      .replace("BITCOIN", "Bitcoin").replace("ETHEREUM", "Ethereum");
    const poolKey = (LIQUIDITY_POOL_KEYS.includes(candidate as LiquidityPoolKey) ? candidate : "SOL/USDC") as LiquidityPoolKey;
    const pool: LiquidityPoolInfo | null = getLiquidityPoolsSkeleton().find((p) => p.key === poolKey) || null;
    const sourceRaw = String(d.sourceToken || d.source || d.pagarCom || d.payWith || "").toUpperCase().trim();
    let initialSource: ZapSourceToken | undefined;
    if (sourceRaw === "SOL" || sourceRaw === "USDC" || sourceRaw === "USDT") initialSource = sourceRaw;
    const parseNum = (v: any) => {
      const s = String(v ?? "").replace(",", ".").match(/-?\d+(?:\.\d+)?/);
      return s ? parseFloat(s[0]) : 0;
    };
    const initialSourceAmount = parseNum(d.amountToken ?? d.amount ?? confirmationData.amount);
    const initialBrlAmount = d.brl || d.amountBrl || d.valorReais ? String(d.brl ?? d.amountBrl ?? d.valorReais) : undefined;
    return { pool, initialSource, initialSourceAmount: initialSourceAmount || undefined, initialBrlAmount };
  }, [confirmationData]);

  const isLiquidityFlow = !!liquidityIntent && !!liquidityIntent.pool;

  useEffect(() => {
    if (isExpanded) {
      initializeWelcome();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isExpanded, initializeWelcome]);

  // Listen to legacy alfred:open events too (compat with other launchers)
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
    window.addEventListener("alfred:open", handler as EventListener);
    return () => window.removeEventListener("alfred:open", handler as EventListener);
  }, [sendMessage]);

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
      if (!isExpanded) setIsExpanded(true);
      handleSend();
    }
  };

  const handleChipClick = (msg: string) => {
    if (!isExpanded) setIsExpanded(true);
    sendMessage(msg);
  };

  const handleConfirm = async () => {
    if (!confirmationData) return;
    // Generate a stable, operation-local toast id up front so it never
    // collides with ids from prior sequential operations.
    const progressToastId: string | number =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let capturedSignature: string | undefined;
    let toastResolved = false;
    let toastStarted = false;
    const handleSignatureSent = (sig: string) => {
      capturedSignature = sig;
      txToast.start("Enviando à rede Solana", progressToastId);
      toastStarted = true;
      dismissConfirmation();
    };
    try {
      const result = await execute(confirmationData, { onSignatureSent: handleSignatureSent });
      await confirmOperation(result);
      const sigToShow = result.txSignature || capturedSignature;
      const isTimeoutError = !result.success && /demorou|timeout|confirmação/i.test(result.error || "");
      if (result.success) {
        if (toastStarted) { txToast.confirm(progressToastId, sigToShow, "Operação concluída"); toastResolved = true; }
        else toast.success("Operação realizada com sucesso! ✅");
      } else if (isTimeoutError && sigToShow) {
        if (toastStarted) { txToast.confirm(progressToastId, sigToShow, "Enviada — confirmação pendente"); toastResolved = true; }
        else toast.success("Transação enviada — confirmação pendente. Verifique no Solscan.");
      } else {
        if (toastStarted) { txToast.fail(progressToastId, result.error || "Operação falhou"); toastResolved = true; }
        else toast.error(result.error || "Operação falhou");
      }
    } catch (err: any) {
      console.error("[HomeAlfredChat] handleConfirm error:", err);
      if (toastStarted) { txToast.fail(progressToastId, err?.message || "Erro inesperado"); toastResolved = true; }
      else toast.error(err?.message || "Erro inesperado");
    } finally {
      if (toastStarted && !toastResolved) txToast.dismiss(progressToastId);
      dismissConfirmation();
    }
  };

  const hasUserMessages = messages.some((m) => m.role === "user");

  return (
    <>
      <Card className={cn("p-3 mb-4 border-primary/20 transition-all duration-300", isExpanded && "shadow-lg")}>
        {isExpanded && (
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-lg">🐳</span>
              <span className="text-sm font-semibold text-foreground">Alfred — Seu Assistente Financeiro</span>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsExpanded(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {isExpanded && (
          <div
            ref={scrollRef}
            className="h-[55vh] max-h-[520px] overflow-y-auto px-1 py-2 space-y-3 mb-2"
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

        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden>🐳</span>
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => !isExpanded && setIsExpanded(true)}
            placeholder={privyLoading ? "Carregando sua carteira..." : "Fale com o Alfred..."}
            className="flex-1 h-9 text-base md:text-sm bg-muted/50 border-border"
            disabled={isLoading || privyLoading}
          />
          <Button
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => {
              if (!isExpanded) setIsExpanded(true);
              handleSend();
            }}
            disabled={isLoading || privyLoading}
            aria-label="Enviar"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>

        {(!isExpanded || !hasUserMessages) && !privyLoading && (
          <div className="flex flex-wrap gap-2 mt-3">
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
      </Card>

      {confirmationData && isLiquidityFlow && liquidityIntent && (
        <LiquidityZapInDialog
          key={confirmationData.id || `liq-${confirmationData.summary}`}
          open={true}
          pool={liquidityIntent.pool}
          initialSource={liquidityIntent.initialSource}
          initialSourceAmount={liquidityIntent.initialSourceAmount}
          initialBrlAmount={liquidityIntent.initialBrlAmount}
          onClose={() => {
            if (liquiditySucceededRef.current) {
              liquiditySucceededRef.current = false;
              return;
            }
            cancelOperation();
          }}
          onSuccess={() => {
            liquiditySucceededRef.current = true;
            void confirmOperation({ success: true });
          }}
        />
      )}
      {confirmationData && !isLiquidityFlow && (
        <AlfredConfirmationModal
          key={confirmationData.id || `${confirmationData.operation || "op"}-${confirmationData.summary}`}
          data={confirmationData}
          onConfirm={handleConfirm}
          onCancel={cancelOperation}
          isExecuting={isExecuting}
        />
      )}
    </>
  );
};

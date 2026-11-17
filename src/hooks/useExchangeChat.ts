import { useRef, useState } from "react";
import { parseExchangeIntent } from "@/services/exchanges/exchangeIntent";
import { exchangeRequest, notifyExchangeChange, type ExchangeAccount, type ExchangeReview } from "@/services/exchanges/exchangeAccounts";

export type ExchangeChatEntry = { id: string; prompt: string; text: string; accounts?: ExchangeAccount[]; review?: ExchangeReview; status: "loading" | "review" | "completed" | "error" | "cancelled" | "unknown" | "executing"; orderId?: string };
export function useExchangeChat() {
  const [entries, setEntries] = useState<ExchangeChatEntry[]>([]);
  const busyRef = useRef(false);
  const update = (id: string, fields: Partial<ExchangeChatEntry>) => setEntries(previous => previous.map(e => e.id === id ? { ...e, ...fields } : e));
  const handleMessage = (prompt: string) => {
    const intent = parseExchangeIntent(prompt);
    if (!intent) return false;
    if (busyRef.current) return true;
    const id = crypto.randomUUID();
    setEntries(previous => [...previous, { id, prompt, text: "Consultando sua corretora", status: "loading" }]);
    if (intent.kind === "clarify") {
      update(id, { status: "completed", text: "Neste módulo, posso consultar saldos e revisar compras à vista. Não faço saques ou transferências de corretoras. Para comprar, informe moeda, orçamento e corretora, por exemplo: compre BTC com 20 USDC na Coinbase. Nenhuma compra foi enviada." });
      return true;
    }
    busyRef.current = true;
    void (async () => {
      try {
        if (intent.kind === "balances") {
          const data = await exchangeRequest<{ accounts: ExchangeAccount[] }>({ action: "balances", provider: intent.provider });
          update(id, { status: "completed", accounts: data.accounts, text: data.accounts.length ? "Seus saldos nas corretoras" : "Você ainda não conectou essa corretora. Conecte sua conta na Carteira." });
        } else {
          const data = await exchangeRequest<{ review: ExchangeReview }>({ action: "prepare", provider: intent.provider, asset: intent.asset, quote: intent.quote, amount: intent.amount });
          update(id, { status: "review", review: data.review, text: "Confira a compra na corretora. Ela só será enviada após sua aprovação." });
        }
      } catch (e) { update(id, { status: "error", text: e instanceof Error ? e.message : "Não foi possível consultar a corretora." }); }
      finally { busyRef.current = false; }
    })();
    return true;
  };
  const approve = async (entry: ExchangeChatEntry) => {
    if (!entry.review || entry.status !== "review" || busyRef.current) return;
    busyRef.current = true; update(entry.id, { status: "executing" });
    try {
      const result = await exchangeRequest<{ status: string; orderId?: string }>({ action: "approve", reviewId: entry.review.id, approved: true });
      update(entry.id, { status: result.status === "completed" ? "completed" : "unknown", orderId: result.orderId, text: result.status === "completed" ? "Ordem aceita pela corretora. Acompanhe a execução na sua conta." : "A ordem ainda não foi confirmada. Não envie outra compra antes de verificar sua corretora." });
      notifyExchangeChange();
    } catch (e) {
      // A lost response is not proof of failure. Query durable state; never resend.
      try {
        const state = await exchangeRequest<{ status: string; orderId?: string }>({ action: "status", reviewId: entry.review.id });
        const uncertain = ["executing", "unknown"].includes(state.status);
        update(entry.id, { status: state.status === "completed" ? "completed" : uncertain ? "unknown" : "error", orderId: state.orderId, text: state.status === "completed" ? "Ordem aceita pela corretora." : uncertain ? "Confirmação pendente. Verifique a corretora antes de solicitar outra compra." : e instanceof Error ? e.message : "Não foi possível concluir a compra." });
      } catch { update(entry.id, { status: "unknown", text: "Não foi possível confirmar o estado da ordem. Confira sua corretora antes de solicitar outra compra." }); }
    } finally { busyRef.current = false; }
  };
  const cancel = async (entry: ExchangeChatEntry) => {
    if (!entry.review || entry.status !== "review") return;
    try { const result = await exchangeRequest<{ status: string }>({ action: "cancel", reviewId: entry.review.id }); update(entry.id, { status: result.status === "cancelled" ? "cancelled" : "unknown", text: result.status === "cancelled" ? "Compra cancelada antes do envio." : "A ordem já está em processamento. Confira sua corretora." }); }
    catch (e) { update(entry.id, { text: e instanceof Error ? e.message : "Não foi possível cancelar." }); }
  };
  return { entries, handleMessage, approve, cancel };
}
import { useRef, useState } from "react";
import { parseExchangeIntent } from "@/services/exchanges/exchangeIntent";
import { exchangeRequest, notifyExchangeChange, type ExchangeAccount, type ExchangeReview } from "@/services/exchanges/exchangeAccounts";
import { uiT } from "@/lib/i18n/messages";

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
    setEntries(previous => [...previous, { id, prompt, text: uiT("exchangeChat.consulting"), status: "loading" }]);
    if (intent.kind === "clarify") {
      update(id, { status: "completed", text: uiT("exchangeChat.clarify") });
      return true;
    }
    busyRef.current = true;
    void (async () => {
      try {
        if (intent.kind === "balances") {
          const data = await exchangeRequest<{ accounts: ExchangeAccount[] }>({ action: "balances", provider: intent.provider });
          update(id, { status: "completed", accounts: data.accounts, text: data.accounts.length ? uiT("exchangeChat.balancesOk") : uiT("exchangeChat.balancesEmpty") });
        } else {
          const data = await exchangeRequest<{ review: ExchangeReview }>({ action: "prepare", provider: intent.provider, asset: intent.asset, quote: intent.quote, amount: intent.amount });
          update(id, { status: "review", review: data.review, text: uiT("exchangeChat.reviewReady") });
        }
      } catch (e) { update(id, { status: "error", text: e instanceof Error ? e.message : uiT("exchangeChat.consultError") }); }
      finally { busyRef.current = false; }
    })();
    return true;
  };
  const approve = async (entry: ExchangeChatEntry) => {
    if (!entry.review || entry.status !== "review" || busyRef.current) return;
    busyRef.current = true; update(entry.id, { status: "executing" });
    try {
      const result = await exchangeRequest<{ status: string; orderId?: string }>({ action: "approve", reviewId: entry.review.id, approved: true });
      update(entry.id, { status: result.status === "completed" ? "completed" : "unknown", orderId: result.orderId, text: result.status === "completed" ? uiT("exchangeChat.orderAccepted") : uiT("exchangeChat.orderUnconfirmed") });
      notifyExchangeChange();
    } catch (e) {
      // A lost response is not proof of failure. Query durable state; never resend.
      try {
        const state = await exchangeRequest<{ status: string; orderId?: string }>({ action: "status", reviewId: entry.review.id });
        const uncertain = ["executing", "unknown"].includes(state.status);
        update(entry.id, { status: state.status === "completed" ? "completed" : uncertain ? "unknown" : "error", orderId: state.orderId, text: state.status === "completed" ? uiT("exchangeChat.orderAcceptedShort") : uncertain ? uiT("exchangeChat.confirmPending") : e instanceof Error ? e.message : uiT("exchangeChat.buyFail") });
      } catch { update(entry.id, { status: "unknown", text: uiT("exchangeChat.stateUnknown") }); }
    } finally { busyRef.current = false; }
  };
  const cancel = async (entry: ExchangeChatEntry) => {
    if (!entry.review || entry.status !== "review") return;
    try { const result = await exchangeRequest<{ status: string }>({ action: "cancel", reviewId: entry.review.id }); update(entry.id, { status: result.status === "cancelled" ? "cancelled" : "unknown", text: result.status === "cancelled" ? uiT("exchangeChat.cancelled") : uiT("exchangeChat.alreadyProcessing") }); }
    catch (e) { update(entry.id, { text: e instanceof Error ? e.message : uiT("exchangeChat.cancelFail") }); }
  };
  return { entries, handleMessage, approve, cancel };
}

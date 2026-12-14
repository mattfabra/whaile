import { useEffect, useState } from "react";
import { Building2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tool, ToolHeader, ToolContent } from "@/components/ai-elements/tool";
import { MessageResponse } from "@/components/ai-elements/message";
import type { ExchangeChatEntry } from "@/hooks/useExchangeChat";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";

export function ExchangeChatCard({ entry, onApprove, onCancel }: { entry: ExchangeChatEntry; onApprove: () => void; onCancel: () => void }) {
  const { t, locale } = useLanguage();
  const loc = intlLocale(locale);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (entry.status !== "review") return; const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, [entry.status]);
  const review = entry.review;
  const expired = !!review && new Date(review.expiresAt).getTime() <= now;
  const state = entry.status === "loading" || entry.status === "executing" ? "input-available" : entry.status === "review" ? "approval-requested" : entry.status === "error" || entry.status === "unknown" ? "output-error" : entry.status === "cancelled" ? "output-denied" : "output-available";
  const providerName = review?.provider === "coinbase" ? "Coinbase" : "Binance";
  return <div className="space-y-3 text-sm text-foreground">
    <MessageResponse>{entry.text}</MessageResponse>
    <Tool defaultOpen={false}>
      <ToolHeader type="dynamic-tool" toolName="corretoras" title={t("exchangeChat.toolTitle")} state={state} />
      <ToolContent>
        <p className="text-xs text-muted-foreground">{entry.prompt}</p>
        {entry.accounts?.map(account => <section key={account.provider} className="space-y-2"><h4 className="flex items-center gap-2 font-medium"><Building2 className="h-4 w-4 text-primary" />{account.provider === "coinbase" ? "Coinbase" : "Binance"}</h4>{account.error ? <p className="text-xs text-destructive">{account.error}</p> : <dl className="divide-y divide-border">{account.balances.filter(b => Number(b.available) > 0 || Number(b.held) > 0).map((b, i) => <div key={`${b.currency}-${i}`} className="flex justify-between gap-3 py-2"><dt>{b.currency}</dt><dd className="tabular-nums">{Number(b.available).toLocaleString(loc, { maximumFractionDigits: 8 })}</dd></div>)}</dl>}</section>)}
        {entry.orderId && <p className="break-all text-xs">{fillMessage(t("exchangeChat.order"), entry.orderId)}</p>}
      </ToolContent>
    </Tool>
    {review && <div className="space-y-3 border-y border-border py-3">
      <p className="font-medium">{fillMessage(t("exchangeChat.buyOn"), review.asset, providerName)}</p>
      <dl className="space-y-2 text-xs"><div className="flex justify-between gap-2"><dt>{t("exchangeChat.budget")}</dt><dd className="font-semibold tabular-nums">{Number(review.amount).toLocaleString(loc, { maximumFractionDigits: 8 })} {review.quote}</dd></div><div className="flex justify-between gap-2"><dt>{t("exchangeChat.pair")}</dt><dd>{review.product}</dd></div>{review.estimatedQuantity && <div className="flex justify-between gap-2"><dt>{t("exchangeChat.estQty")}</dt><dd>≈ {Number(review.estimatedQuantity).toLocaleString(loc, { maximumFractionDigits: 8 })} {review.asset}</dd></div>}<div className="flex justify-between gap-2"><dt>{t("exchangeChat.estFee")}</dt><dd>{review.estimatedFee ? `${Number(review.estimatedFee).toLocaleString(loc, { maximumFractionDigits: 8 })} ${review.quote}` : t("exchangeChat.feeByExchange")}</dd></div></dl>
      <p className="text-[11px] leading-relaxed text-muted-foreground">{t("exchangeChat.marketBuyNote")}</p>
      {entry.status === "review" && <><p className="text-[11px] text-muted-foreground">{expired ? t("exchangeChat.reviewExpired") : fillMessage(t("exchangeChat.validUntil"), new Date(review.expiresAt).toLocaleTimeString(loc))}</p><div className="flex gap-2"><Button variant="outline" size="sm" onClick={onCancel}>{t("common.cancel")}</Button><Button size="sm" disabled={expired} onClick={onApprove} className="flex-1 gap-1"><Check className="h-4 w-4" />{t("exchangeChat.approveBuy")}</Button></div></>}
      {entry.status === "executing" && <p role="status" className="text-xs text-muted-foreground">{t("exchangeChat.sending")}</p>}
    </div>}
  </div>;
}

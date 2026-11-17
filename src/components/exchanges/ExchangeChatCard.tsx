import { useEffect, useState } from "react";
import { Building2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tool, ToolHeader, ToolContent } from "@/components/ai-elements/tool";
import { MessageResponse } from "@/components/ai-elements/message";
import type { ExchangeChatEntry } from "@/hooks/useExchangeChat";

export function ExchangeChatCard({ entry, onApprove, onCancel }: { entry: ExchangeChatEntry; onApprove: () => void; onCancel: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (entry.status !== "review") return; const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, [entry.status]);
  const review = entry.review;
  const expired = !!review && new Date(review.expiresAt).getTime() <= now;
  const state = entry.status === "loading" || entry.status === "executing" ? "input-available" : entry.status === "review" ? "approval-requested" : entry.status === "error" || entry.status === "unknown" ? "output-error" : entry.status === "cancelled" ? "output-denied" : "output-available";
  return <div className="space-y-3 text-sm text-foreground">
    <MessageResponse>{entry.text}</MessageResponse>
    <Tool defaultOpen={false}>
      <ToolHeader type="dynamic-tool" toolName="corretoras" title="Conta da corretora" state={state} />
      <ToolContent>
        <p className="text-xs text-muted-foreground">{entry.prompt}</p>
        {entry.accounts?.map(account => <section key={account.provider} className="space-y-2"><h4 className="flex items-center gap-2 font-medium"><Building2 className="h-4 w-4 text-primary" />{account.provider === "coinbase" ? "Coinbase" : "Binance"}</h4>{account.error ? <p className="text-xs text-destructive">{account.error}</p> : <dl className="divide-y divide-border">{account.balances.filter(b => Number(b.available) > 0 || Number(b.held) > 0).map((b, i) => <div key={`${b.currency}-${i}`} className="flex justify-between gap-3 py-2"><dt>{b.currency}</dt><dd className="tabular-nums">{Number(b.available).toLocaleString("pt-BR", { maximumFractionDigits: 8 })}</dd></div>)}</dl>}</section>)}
        {entry.orderId && <p className="break-all text-xs">Ordem: {entry.orderId}</p>}
      </ToolContent>
    </Tool>
    {review && <div className="space-y-3 border-y border-border py-3">
      <p className="font-medium">Comprar {review.asset} na {review.provider === "coinbase" ? "Coinbase" : "Binance"}</p>
      <dl className="space-y-2 text-xs"><div className="flex justify-between gap-2"><dt>Orçamento</dt><dd className="font-semibold tabular-nums">{Number(review.amount).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} {review.quote}</dd></div><div className="flex justify-between gap-2"><dt>Par</dt><dd>{review.product}</dd></div>{review.estimatedQuantity && <div className="flex justify-between gap-2"><dt>Quantidade estimada</dt><dd>≈ {Number(review.estimatedQuantity).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} {review.asset}</dd></div>}<div className="flex justify-between gap-2"><dt>Taxa estimada</dt><dd>{review.estimatedFee ? `${Number(review.estimatedFee).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} ${review.quote}` : "Definida pela corretora"}</dd></div></dl>
      <p className="text-[11px] leading-relaxed text-muted-foreground">Compra à vista a mercado. Preço e quantidade podem variar na execução. Sem saques ou transferências.</p>
      {entry.status === "review" && <><p className="text-[11px] text-muted-foreground">{expired ? "Revisão expirada. Solicite uma nova." : `Válida até ${new Date(review.expiresAt).toLocaleTimeString("pt-BR")}`}</p><div className="flex gap-2"><Button variant="outline" size="sm" onClick={onCancel}>Cancelar</Button><Button size="sm" disabled={expired} onClick={onApprove} className="flex-1 gap-1"><Check className="h-4 w-4" />Aprovar compra</Button></div></>}
      {entry.status === "executing" && <p role="status" className="text-xs text-muted-foreground">Enviando uma única ordem para a corretora...</p>}
    </div>}
  </div>;
}
import React, { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { buildRebalancePlan, IDLE_CASH_ALTERNATIVES, REBALANCE_TARGET_PCT } from '@/services/alfred/rebalancePlan';
import { preloadSwap } from '@/components/trading/preloadSwap';
import { useNavigate } from 'react-router-dom';

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));
const shell = 'mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3';
const money = (n: number | null) => n === null ? 'Indisponível' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const riskTone = { baixo: 'text-success', 'médio': 'text-warning', alto: 'text-destructive' } as const;

function useAnalytics() {
  const { address, isConnected, isLoadingBalance } = useUnifiedWallet();
  const data = useSyncExternalStore(subscribePortfolioAnalytics, () => readPortfolioAnalytics(address), () => null);
  return { data, ready: isConnected && !isLoadingBalance && !!data, isConnected };
}
const waiting = (connected: boolean) => <div className="mt-2 border-t border-border py-3 text-xs text-muted-foreground">{connected ? 'Aguardando dados da carteira.' : 'Conecte sua carteira para ver esta análise.'}</div>;

const Bar = ({ label, before, after }: { label: string; before: number; after: number }) => (
  <div className="py-1.5">
    <div className="flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="tabular-nums text-foreground">{pct(before)} → {pct(after)}</span></div>
    <div className="mt-1 grid gap-0.5" aria-hidden="true">
      <span className="h-1.5 rounded-full bg-muted-foreground/40" style={{ width: `${Math.min(100, before)}%` }} />
      <span className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, after)}%` }} />
    </div>
  </div>
);

export const RebalanceCard = React.memo(function RebalanceCard() {
  const { data, ready, isConnected } = useAnalytics();
  const [open, setOpen] = useState(false);
  if (!ready) return waiting(isConnected);
  const plan = buildRebalancePlan(data);
  if (!plan) return <div className={shell}><p className="text-xs text-muted-foreground">Nenhum ativo passa de {REBALANCE_TARGET_PCT}% da carteira. Não há rebalanceamento a sugerir agora.</p></div>;
  return <section aria-label="Rebalanceamento" className={shell}>
    <h3 className="text-sm font-semibold text-foreground">Rebalanceamento rápido</h3>
    <p className="mt-1 text-xs text-muted-foreground">Cenário para revisar: limitar {plan.asset} a {REBALANCE_TARGET_PCT}% movendo cerca de {money(plan.moveBrl)} para caixa em USDC.</p>
    <div className="mt-2"><Bar label={plan.asset} before={plan.beforePct} after={plan.afterPct} /><Bar label="Caixa (USDC/USDT)" before={plan.cashBeforePct} after={plan.cashAfterPct} /></div>
    <p className="mt-1 text-[10px] text-muted-foreground">Cinza: hoje. Destaque: depois. Não é recomendação; vender pode gerar imposto e taxa.</p>
    <Button variant="ghost" size="sm" className="mt-2 gap-1 text-xs" onPointerEnter={() => { void preloadSwap().catch(() => {}); }} onClick={() => setOpen(true)}><ArrowLeftRight className="h-3.5 w-3.5" />Revisar no Swap</Button>
    {open && <Suspense fallback={null}><SwapDialog open={open} onOpenChange={setOpen} preselectedToken="USDC" /></Suspense>}
  </section>;
});

export const IdleCashCard = React.memo(function IdleCashCard() {
  const { data, ready, isConnected } = useAnalytics();
  const [token, setToken] = useState<string | null>(null);
  const navigate = useNavigate();
  return <>{!ready || !data ? waiting(isConnected) : <section aria-label="Caixa parado" className={shell}>
    <h3 className="text-sm font-semibold text-foreground">Caixa parado: {money(data.idleCash.valueBrl)}</h3>
    <p className="mt-1 text-xs text-muted-foreground">Opções para comparar. Não é recomendação de investimento; retorno não é garantido.</p>
    <ul className="mt-2 divide-y divide-border">{IDLE_CASH_ALTERNATIVES.map(o => <li key={o.symbol} className="flex items-center justify-between gap-2 py-1.5">
      <span className="min-w-0"><span className="block text-xs text-foreground">{o.label}</span><span className="block text-[10px] leading-relaxed text-muted-foreground">{o.note} · <span className={riskTone[o.risk]}>risco {o.risk}</span></span></span>
      <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2 text-xs" onPointerEnter={() => { if (!o.path) void preloadSwap().catch(() => {}); }} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); if (o.path) navigate(o.path); else setToken(o.symbol); }}>Revisar</Button>
    </li>)}</ul>
  </section>}
    {token && <Suspense fallback={null}><SwapDialog open={!!token} onOpenChange={o => { if (!o) setToken(null); }} preselectedToken={token} /></Suspense>}
  </>;
});

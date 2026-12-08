import React, { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { buildConcentrationView, excessOverCap, IDLE_CASH_ALTERNATIVES } from '@/services/alfred/rebalancePlan';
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

export const RebalanceCard = React.memo(function RebalanceCard() {
  const { data, ready, isConnected } = useAnalytics();
  const [cap, setCap] = useState('');
  if (!ready) return waiting(isConnected);
  const v = buildConcentrationView(data);
  if (!v) return <div className={shell}><p className="text-xs text-muted-foreground">Não há concentração relevante fora de caixa para mostrar agora.</p></div>;
  const capNum = cap.trim() === '' ? null : Number(cap.replace(',', '.'));
  const excess = capNum !== null ? excessOverCap(v, capNum) : null;
  return <section aria-label="Concentração da carteira" className={shell}>
    <h3 className="text-sm font-semibold text-foreground">Concentração da carteira</h3>
    <p className="mt-1 text-xs text-muted-foreground">Hoje {pct(v.pct)} da sua carteira está em {v.asset} ({money(v.assetBrl)}).</p>
    <div className="mt-2 h-1.5 rounded-full bg-muted" aria-hidden="true"><span className="block h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, v.pct)}%` }} /></div>
    <p className="mt-2 text-xs text-foreground">Se {v.asset} cair {v.dropPct}%, a carteira perde cerca de {money(v.dropLossBrl)}.</p>
    <label className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">Simular meu teto por ativo (%)
      <input inputMode="decimal" value={cap} onChange={e => setCap(e.target.value)} placeholder="ex.: 40" className="h-8 w-16 rounded-md border border-border bg-background px-2 text-right text-xs text-foreground" />
    </label>
    {capNum !== null && <p className="mt-1 text-xs text-muted-foreground">{excess === null ? 'Digite um teto válido.' : excess === 0 ? `${v.asset} já está abaixo de ${pct(capNum)}.` : `Acima de ${pct(capNum)} ficam cerca de ${money(excess)} em ${v.asset}.`}</p>}
    <p className="mt-2 text-[10px] text-muted-foreground">Opinião da whaile IA, não recomendação. A decisão de quanto e quando é sua.</p>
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

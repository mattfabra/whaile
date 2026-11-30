import React, { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { preloadSwap } from '@/components/trading/preloadSwap';

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));
const labels = { crypto: 'Criptomoedas', rwa: 'Ativos reais', stables: 'Caixa disponível', yield: 'Em rendimento' };
const colors = { crypto: 'hsl(var(--wealth-crypto))', rwa: 'hsl(var(--wealth-rwa))', stables: 'hsl(var(--wealth-stables))', yield: 'hsl(var(--wealth-yield))' };
const money = (n: number | null) => n === null ? 'Indisponível' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const percent = (n: number | null) => n === null ? 'Indisponível' : `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export const WealthDiagnosticCard = React.memo(function WealthDiagnosticCard() {
  const { address, isLoadingBalance, isConnected } = useUnifiedWallet();
  const data = useSyncExternalStore(subscribePortfolioAnalytics, () => readPortfolioAnalytics(address), () => null);
  const navigate = useNavigate();
  const [swapOpen, setSwapOpen] = useState(false);
  if (!isConnected || isLoadingBalance || !data) return <div className="mt-2 border-t border-border py-3 text-xs text-muted-foreground">{isConnected ? 'Diagnóstico aguardando dados da carteira.' : 'Conecte sua carteira para consultar o diagnóstico patrimonial.'}</div>;
  const level = data.concentration.level;
  return <section aria-label="Diagnóstico patrimonial" className="mt-2 min-w-0 rounded-lg border border-border bg-card p-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-semibold text-foreground">Diagnóstico patrimonial</h3><span className="text-xs tabular-nums text-foreground">{money(data.totalBrl)}</span></div>
    <p className="mt-1 text-[10px] text-muted-foreground">Patrimônio bruto, sem descontar dívidas. Não é P/L.</p>
    {!data.complete && <p className="mt-2 text-xs text-warning">Cobertura incompleta: valores conhecidos apenas; percentuais e concentração indisponíveis.</p>}
    {data.complete && data.totalUsd > 0 && <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full" aria-hidden="true">{data.classes.map(c => <span key={c.key} style={{ width: `${c.pct ?? 0}%`, background: colors[c.key] }} />)}</div>}
    <dl className="mt-2 divide-y divide-border">{data.classes.map(c => <div key={c.key} className="flex flex-wrap items-center justify-between gap-1 py-2 text-xs"><dt className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[c.key] }} />{labels[c.key]}</dt><dd className="tabular-nums text-foreground">{money(c.valueBrl)} · {percent(c.pct)}</dd></div>)}</dl>
    <p className={`mt-2 text-xs ${level === 'high' || level === 'moderate' ? 'text-warning' : 'text-muted-foreground'}`}><span className="font-medium">{level === 'high' ? 'Concentração alta' : level === 'moderate' ? 'Concentração moderada' : level === 'balanced' ? 'Concentração equilibrada' : 'Concentração indisponível'}</span>{data.concentration.largestPct !== null && <> · {data.concentration.largestAsset}: {percent(data.concentration.largestPct)}</>}</p>
    {data.concentration.hhi !== null && <p className="mt-1 text-[10px] text-muted-foreground">HHI {data.concentration.hhi.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}/10.000. Mede concentração, não todos os riscos.</p>}
    {data.idleCash.hasIdleCashAlert && <div className="mt-3 border-t border-border pt-3"><p className="text-xs font-medium text-warning">Caixa sem rendimento: {money(data.idleCash.valueBrl)} ({percent(data.idleCash.pct)})</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Cenário ilustrativo USDY (Ondo) a 4,5–5% a.a.: {money(data.idleCash.potentialAnnualBrlMin)} a {money(data.idleCash.potentialAnnualBrlMax)} em um ano, antes de taxas, impostos e variação cambial. Taxa hipotética, não cotação atual nem garantia. Aplicar reduz o caixa disponível e envolve riscos.</p></div>}
    <div className="mt-3 flex flex-wrap gap-2"><Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => navigate('/earn?tab=realyield')}><ArrowUpRight className="h-3.5 w-3.5" />Ver rendimentos</Button><Button variant="ghost" size="sm" className="gap-1 text-xs" onPointerEnter={() => { void preloadSwap().catch(() => {}); }} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setSwapOpen(true); }}><ArrowLeftRight className="h-3.5 w-3.5" />Abrir Swap</Button></div>
    {data.fiscalReminder ? <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">{data.fiscalReminder}</p> : null}
    {swapOpen && <Suspense fallback={null}><SwapDialog open={swapOpen} onOpenChange={setSwapOpen} /></Suspense>}
  </section>;
});
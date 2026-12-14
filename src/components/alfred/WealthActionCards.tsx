import React, { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { buildConcentrationView, excessOverCap, idleCashAlternatives, riskLabel } from '@/services/alfred/rebalancePlan';
import { preloadSwap } from '@/components/trading/preloadSwap';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';
import { alfredTF } from '@/lib/i18n/alfredLocale';

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));
const shell = 'mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3';
const riskTone = { baixo: 'text-success', 'médio': 'text-warning', alto: 'text-destructive' } as const;

function useAnalytics() {
  const { address, isConnected, isLoadingBalance } = useUnifiedWallet();
  const data = useSyncExternalStore(subscribePortfolioAnalytics, () => readPortfolioAnalytics(address), () => null);
  return { data, ready: isConnected && !isLoadingBalance && !!data, isConnected };
}

export const RebalanceCard = React.memo(function RebalanceCard() {
  const { t, locale } = useLanguage();
  const { data, ready, isConnected } = useAnalytics();
  const [cap, setCap] = useState('');
  const money = (n: number | null) =>
    n === null ? t('wealth.unavailable') : n.toLocaleString(intlLocale(locale), { style: 'currency', currency: 'BRL' });
  const pct = (n: number) => `${n.toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })}%`;
  const waiting = (connected: boolean) => (
    <div className="mt-2 border-t border-border py-3 text-xs text-muted-foreground">
      {connected ? t('wealth.waitingData') : t('wealth.connectForAnalysis')}
    </div>
  );
  if (!ready) return waiting(isConnected);
  const v = buildConcentrationView(data);
  if (!v) return <div className={shell}><p className="text-xs text-muted-foreground">{t('wealth.noConc')}</p></div>;
  const capNum = cap.trim() === '' ? null : Number(cap.replace(',', '.'));
  const excess = capNum !== null ? excessOverCap(v, capNum) : null;
  return <section aria-label={t('wealth.concTitle')} className={shell}>
    <h3 className="text-sm font-semibold text-foreground">{t('wealth.concTitle')}</h3>
    <p className="mt-1 text-xs text-muted-foreground">{alfredTF('wealth.concToday', [pct(v.pct), v.asset, money(v.assetBrl)], locale)}</p>
    <div className="mt-2 h-1.5 rounded-full bg-muted" aria-hidden="true"><span className="block h-1.5 rounded-full bg-primary" style={{ width: `${Math.min(100, v.pct)}%` }} /></div>
    <p className="mt-2 text-xs text-foreground">{alfredTF('wealth.concDrop', [v.asset, v.dropPct, money(v.dropLossBrl)], locale)}</p>
    <label className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">{t('wealth.simCap')}
      <input inputMode="decimal" value={cap} onChange={e => setCap(e.target.value)} placeholder={t('wealth.capPlaceholder')} className="h-8 w-16 rounded-md border border-border bg-background px-2 text-right text-xs text-foreground" />
    </label>
    {capNum !== null && <p className="mt-1 text-xs text-muted-foreground">{excess === null ? t('wealth.capInvalid') : excess === 0 ? alfredTF('wealth.capBelow', [v.asset, pct(capNum)], locale) : alfredTF('wealth.capAbove', [pct(capNum), money(excess), v.asset], locale)}</p>}
    <p className="mt-2 text-[10px] text-muted-foreground">{t('wealth.opinionDisclaimer')}</p>
  </section>;
});

export const IdleCashCard = React.memo(function IdleCashCard() {
  const { t, locale } = useLanguage();
  const { data, ready, isConnected } = useAnalytics();
  const [token, setToken] = useState<string | null>(null);
  const navigate = useNavigate();
  const money = (n: number | null) =>
    n === null ? t('wealth.unavailable') : n.toLocaleString(intlLocale(locale), { style: 'currency', currency: 'BRL' });
  const waiting = (connected: boolean) => (
    <div className="mt-2 border-t border-border py-3 text-xs text-muted-foreground">
      {connected ? t('wealth.waitingData') : t('wealth.connectForAnalysis')}
    </div>
  );
  const options = idleCashAlternatives(locale);
  return <>{!ready || !data ? waiting(isConnected) : <section aria-label={alfredTF('wealth.idleTitle', [money(data.idleCash.valueBrl)], locale)} className={shell}>
    <h3 className="text-sm font-semibold text-foreground">{alfredTF('wealth.idleTitle', [money(data.idleCash.valueBrl)], locale)}</h3>
    <p className="mt-1 text-xs text-muted-foreground">{t('wealth.idleCompare')}</p>
    <ul className="mt-2 divide-y divide-border">{options.map(o => <li key={o.symbol} className="flex items-center justify-between gap-2 py-1.5">
      <span className="min-w-0"><span className="block text-xs text-foreground">{o.label}</span><span className="block text-[10px] leading-relaxed text-muted-foreground">{o.note} · <span className={riskTone[o.risk]}>{alfredTF('wealth.riskPrefix', [riskLabel(o.risk, locale)], locale)}</span></span></span>
      <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2 text-xs" onPointerEnter={() => { if (!o.path) void preloadSwap().catch(() => {}); }} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); if (o.path) navigate(o.path); else setToken(o.symbol); }}>{t('wealth.review')}</Button>
    </li>)}</ul>
  </section>}
    {token && <Suspense fallback={null}><SwapDialog open={!!token} onOpenChange={o => { if (!o) setToken(null); }} preselectedToken={token} /></Suspense>}
  </>;
});

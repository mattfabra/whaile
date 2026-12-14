import React, { lazy, Suspense, useState } from 'react';
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { preloadSwap } from '@/components/trading/preloadSwap';
import { observedSimulationApy, projectYield, simulationProducts, type SimulationRequest } from '@/services/alfred/readOnlyWealth';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale } from '@/lib/i18n/messages';

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));

export const YieldSimulationCard = React.memo(function YieldSimulationCard({ request }: { request: SimulationRequest }) {
  const { t, locale } = useLanguage();
  const money = (n: number) => n.toLocaleString(intlLocale(locale), { style: 'currency', currency: 'BRL' });
  const rates = useLiveApyRates();
  const [token, setToken] = useState<string | null>(null);
  return <section aria-label={t('yieldSim.aria')} className="mt-2 w-full min-w-0 rounded-lg border border-border bg-card p-3">
    <h3 className="text-sm font-semibold text-foreground">{fillMessage(t('yieldSim.title'), money(request.amountBrl))}</h3>
    <ul className="mt-2 divide-y divide-border">
      {request.products.map(product => {
        const definition = simulationProducts[product];
        const apy = observedSimulationApy(product, rates);
        const result = apy === null ? null : projectYield(request.amountBrl, apy, request.months);
        return <li key={product} className="py-2">
          <p className="text-xs font-medium text-foreground">{definition.name}</p>
          {result ? <>
            <dl className="my-2 space-y-1 text-xs text-muted-foreground">
              <div className="flex flex-wrap justify-between gap-1"><dt>{t('yieldSim.firstMonth')}</dt><dd className="tabular-nums text-foreground">{money(result.monthly)}</dd></div>
              <div className="flex flex-wrap justify-between gap-1"><dt>{fillMessage(t('yieldSim.inMonths'), request.months.toLocaleString(intlLocale(locale), { maximumFractionDigits: 2 }))}</dt><dd className="tabular-nums text-foreground">{money(result.horizonGain)}</dd></div>
              <div className="flex flex-wrap justify-between gap-1"><dt>{t('yieldSim.inOneYear')}</dt><dd className="tabular-nums text-foreground">{money(result.annual)}</dd></div>
            </dl>
            {definition.path ? <Button asChild variant="ghost" size="sm" className="gap-1 text-xs"><Link to={definition.path}><ArrowUpRight className="h-3.5 w-3.5" />{t('yieldSim.reviewDeposit')}</Link></Button>
              : <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => setToken(definition.token)}><ArrowLeftRight className="h-3.5 w-3.5" />{t('yieldSim.reviewSwap')}</Button>}
          </> : <p className="mt-1 text-xs text-muted-foreground">{t('yieldSim.rateUnavailable')}</p>}
        </li>;
      })}
    </ul>
    <p className="mt-2 text-[10px] text-muted-foreground">{t('yieldSim.disclaimer')}</p>
    {token && <Suspense fallback={null}><SwapDialog open={!!token} onOpenChange={open => { if (!open) setToken(null); }} preselectedToken={token} /></Suspense>}
  </section>;
});

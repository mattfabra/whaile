import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, ChartNoAxesCombined } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { bankerObservations, type BriefLendingPosition } from '@/services/alfred/bankerBriefing';
import { loadEventRadar } from '@/services/alfred/eventRadar';
import type { UserMemory } from '@/services/alfred/userMemoryService';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';

export const BankerBriefing = React.memo(function BankerBriefing({ wallet, owner, memory, tokens, positions, onExplore }: {
  wallet: string | null; owner?: string; memory: UserMemory;
  tokens: Array<{ mint: string; amount: number }>; positions: BriefLendingPosition[]; onExplore: () => void;
}) {
  const { locale, t } = useLanguage();
  const dateLocale = intlLocale(locale);
  const analytics = useSyncExternalStore(subscribePortfolioAnalytics, () => readPortfolioAnalytics(wallet), () => null);
  const { rate } = useUsdBrlRate();
  const [expanded, setExpanded] = useState(false);
  const observations = useMemo(() => bankerObservations(analytics, positions, rate), [analytics, positions, rate]);
  const heldMints = useMemo(() => tokens.filter(t => t.amount > 0).map(t => t.mint).sort(), [tokens]);
  const radar = useQuery({
    queryKey: ['banker-earnings', owner, wallet, memory.radar.earnings, heldMints, locale],
    enabled: Boolean(owner && wallet && memory.radar.earnings), staleTime: 5 * 60_000, retry: false,
    queryFn: () => loadEventRadar({ ...memory, radar: { ...memory.radar, sentiment: false, earnings: true } }, tokens, locale),
  });
  if (!wallet || (!observations.length && !radar.data?.earnings.length)) return null;
  const news = radar.data?.earnings ?? [];
  return <section aria-label={t('briefing.aria')} className="space-y-2 border-b border-border pb-3 text-sm">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-medium">{t('briefing.title')}</h3>
      <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={expanded ? t('briefing.collapse') : t('briefing.expand')} onClick={() => setExpanded(v => !v)}>{expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button>
    </div>
    {expanded && (
      <>
        {observations.map(line => <p key={line} className="leading-relaxed text-muted-foreground">{line}</p>)}
        {news.map(a => <a key={`${a.symbol}:${a.id}`} href={a.url} target="_blank" rel="noopener noreferrer" className="block min-w-0 max-w-full overflow-hidden break-words [overflow-wrap:anywhere] underline underline-offset-4">{a.symbol}: {a.title}<span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{a.source} · {new Date(a.date).toLocaleDateString(dateLocale)}</span></a>)}
        {analytics?.complete && analytics.idleCash.hasIdleCashAlert && <Button variant="ghost" size="sm" className="h-auto min-h-11 whitespace-normal px-0 text-primary" onClick={onExplore}><ChartNoAxesCombined className="mr-2 h-4 w-4 shrink-0" />{t('briefing.compareCash')}</Button>}
        <p className="text-xs leading-relaxed text-muted-foreground">{t('briefing.disclaimer')}</p>
      </>
    )}
  </section>;
});

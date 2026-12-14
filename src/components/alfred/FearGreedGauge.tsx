import React, { useEffect, useState } from 'react';
import { historicalSentiment, loadFearGreed, sentimentPoint, type FearGreedSample } from '@/services/market/fearGreed';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';
import { alfredTF } from '@/lib/i18n/alfredLocale';

const bands = [
  { start: 0, end: 24.5, token: 'sentiment-extreme-fear' },
  { start: 24.5, end: 44.5, token: 'sentiment-fear' },
  { start: 44.5, end: 55.5, token: 'sentiment-neutral' },
  { start: 55.5, end: 75.5, token: 'sentiment-greed' },
  { start: 75.5, end: 100, token: 'sentiment-extreme-greed' },
];

export const FearGreedGauge = React.memo(function FearGreedGauge() {
  const { t, locale } = useLanguage();
  const [samples, setSamples] = useState<FearGreedSample[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadFearGreed().then(data => { if (alive) setSamples(data); }).catch(() => { if (alive) setSamples([]); });
    return () => { alive = false; };
  }, []);
  const describe = (v: number) =>
    v <= 24 ? t('fg.describe0') : v <= 44 ? t('fg.describe1') : v <= 55 ? t('fg.describe2') : v <= 75 ? t('fg.describe3') : t('fg.describe4');
  const labelFor = (v: number) => {
    const key =
      v <= 24 ? 'sentiment.extremeFear'
        : v <= 44 ? 'sentiment.fear'
          : v <= 55 ? 'sentiment.neutral'
            : v <= 75 ? 'sentiment.greed'
              : 'sentiment.extremeGreed';
    return t(key);
  };
  const current = samples?.[0];
  if (!current) {
    return (
      <p className="py-3 text-xs text-muted-foreground" role="status">
        {samples === null ? t('fg.loading') : t('fg.unavailable')}
      </p>
    );
  }
  const point = sentimentPoint(current.value);
  const currentLabel = labelFor(current.value);
  return <section aria-label={t('fg.aria')} className="min-w-0">
    <h3 className="text-xs font-medium text-muted-foreground">{t('fg.title')}</h3>
    <div className="relative mx-auto mt-2 w-full max-w-[280px]">
      <svg viewBox="0 0 220 118" className="w-full" role="img" aria-label={alfredTF('fg.of100', [current.value, currentLabel], locale)}>
        {bands.map(b => {
          const start = sentimentPoint(b.start + (b.start ? 0.6 : 0));
          const end = sentimentPoint(b.end - (b.end < 100 ? 0.6 : 0));
          return <path key={b.token} d={`M ${start.x} ${start.y} A 86 86 0 0 1 ${end.x} ${end.y}`} fill="none" stroke={`hsl(var(--${b.token}))`} strokeWidth="15" />;
        })}
        <circle cx={point.x} cy={point.y} r="6" fill="hsl(var(--sentiment-indicator))" stroke="hsl(var(--card))" strokeWidth="2" />
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center"><p className="text-4xl font-semibold leading-none tabular-nums text-foreground">{current.value}</p><p className="mt-1 text-xs font-medium text-foreground">{currentLabel}</p></div>
    </div>
    <dl className="mt-3 grid grid-cols-3 gap-2 border-y border-border py-2">
      {[{ label: t('fg.yesterday'), days: 1 }, { label: t('fg.lastWeek'), days: 7 }, { label: t('fg.lastMonth'), days: 30 }].map(item => {
        const old = historicalSentiment(samples ?? [], item.days);
        return <div key={item.days} className="min-w-0"><dt className="text-[10px] text-muted-foreground">{item.label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">{old?.value ?? t('wealth.unavailable')}</dd><dd className="text-[10px] text-muted-foreground">{old ? labelFor(old.value) : ''}</dd></div>;
      })}
    </dl>
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{alfredTF('fg.body', [describe(current.value)], locale)}</p>
    <p className="mt-2 text-[10px] text-muted-foreground">{alfredTF('fg.source', [new Date(current.at).toLocaleDateString(intlLocale(locale))], locale)}</p>
  </section>;
});

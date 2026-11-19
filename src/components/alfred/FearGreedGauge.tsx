import React, { useEffect, useState } from 'react';
import { fearGreedLabel, historicalSentiment, loadFearGreed, sentimentPoint, type FearGreedSample } from '@/services/market/fearGreed';
const bands = [
  { start: 0, end: 24.5, token: 'sentiment-extreme-fear' },
  { start: 24.5, end: 44.5, token: 'sentiment-fear' },
  { start: 44.5, end: 55.5, token: 'sentiment-neutral' },
  { start: 55.5, end: 75.5, token: 'sentiment-greed' },
  { start: 75.5, end: 100, token: 'sentiment-extreme-greed' },
];
const describe = (v: number) => v <= 24 ? 'Receio intenso entre os investidores.' : v <= 44 ? 'Cautela entre os investidores.' : v <= 55 ? 'Equilíbrio entre receio e otimismo.' : v <= 75 ? 'Otimismo entre os investidores.' : 'Euforia entre os investidores.';
export const FearGreedGauge = React.memo(function FearGreedGauge() {
  const [samples, setSamples] = useState<FearGreedSample[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadFearGreed().then(data => { if (alive) setSamples(data); }).catch(() => { if (alive) setSamples([]); });
    return () => { alive = false; };
  }, []);
  const current = samples?.[0];
  if (!current) return <p className="py-3 text-xs text-muted-foreground" role="status">{samples === null ? 'Carregando sentimento...' : 'Índice de Medo e Ganância indisponível no momento.'}</p>;
  const point = sentimentPoint(current.value);
  return <section aria-label="Índice de Medo e Ganância" className="min-w-0">
    <h3 className="text-xs font-medium text-muted-foreground">Medo e Ganância</h3>
    <div className="relative mx-auto mt-2 w-full max-w-[280px]">
      <svg viewBox="0 0 220 118" className="w-full" role="img" aria-label={`${current.value} de 100, ${fearGreedLabel(current.value)}`}>
        {bands.map(b => {
          const start = sentimentPoint(b.start + (b.start ? 0.6 : 0));
          const end = sentimentPoint(b.end - (b.end < 100 ? 0.6 : 0));
          return <path key={b.token} d={`M ${start.x} ${start.y} A 86 86 0 0 1 ${end.x} ${end.y}`} fill="none" stroke={`hsl(var(--${b.token}))`} strokeWidth="15" />;
        })}
        <circle cx={point.x} cy={point.y} r="6" fill="hsl(var(--sentiment-indicator))" stroke="hsl(var(--card))" strokeWidth="2" />
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center"><p className="text-4xl font-semibold leading-none tabular-nums text-foreground">{current.value}</p><p className="mt-1 text-xs font-medium text-foreground">{fearGreedLabel(current.value)}</p></div>
    </div>
    <dl className="mt-3 grid grid-cols-3 gap-2 border-y border-border py-2">
      {[{ label: 'Ontem', days: 1 }, { label: 'Semana passada', days: 7 }, { label: 'Mês passado', days: 30 }].map(item => {
        const old = historicalSentiment(samples ?? [], item.days);
        return <div key={item.days} className="min-w-0"><dt className="text-[10px] text-muted-foreground">{item.label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">{old?.value ?? 'Indisponível'}</dd><dd className="text-[10px] text-muted-foreground">{old ? fearGreedLabel(old.value) : ''}</dd></div>;
      })}
    </dl>
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">O índice vai de 0 (medo) a 100 (ganância) e resume o sentimento cripto, com foco em Bitcoin. {describe(current.value)} Não prevê preços nem recomenda compra ou venda.</p>
    <p className="mt-2 text-[10px] text-muted-foreground">Fonte: Alternative.me · {new Date(current.at).toLocaleDateString('pt-BR')}</p>
  </section>;
});

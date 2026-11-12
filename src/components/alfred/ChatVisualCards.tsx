import React, { useEffect, useState } from 'react';
import { TokenStatsWidget } from '@/components/trading/market/TokenStatsWidget';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import type { ChatVisual } from '@/services/alfred/marketFocus';

const shell = 'mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3';
const fmtPct = (v: number) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}% a.a.`;

const CompareCard = ({ symbols }: { symbols: [string, string] }) => (
  <div className={shell}>
    <p className="mb-2 text-xs font-medium text-muted-foreground">Comparativo</p>
    <div className="grid grid-cols-2 gap-2">
      {symbols.map(s => (
        <div key={s} className="min-w-0 overflow-hidden rounded-md bg-muted/40 p-2">
          <TokenStatsWidget symbol={s} compact />
        </div>
      ))}
    </div>
  </div>
);

const ApyCard = () => {
  const rates = useLiveApyRates();
  const live = new Date(rates.fetchedAt).getTime() > 0;
  const rows = [
    { name: 'USDY (Ondo)', v: rates.rwa.ondoUsdy },
    { name: 'syrupUSDC (Maple)', v: rates.rwa.mapleSyrup },
    { name: 'jitoSOL (Jito)', v: rates.staking.jitosol },
    { name: 'bSOL (BlazeStake)', v: rates.staking.bsol },
  ];
  return (
    <div className={shell}>
      <p className="mb-2 text-xs font-medium text-muted-foreground">Rendimento estimado atual</p>
      {live ? (
        <div className="grid grid-cols-2 gap-2">
          {rows.map(r => (
            <div key={r.name} className="rounded-md bg-muted/40 p-2">
              <p className="truncate text-[11px] text-muted-foreground">{r.name}</p>
              <p className="text-sm font-semibold text-foreground">{Number.isFinite(r.v) && r.v > 0 ? fmtPct(r.v) : 'Indisponível'}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Taxas atuais indisponíveis no momento.</p>
      )}
      <p className="mt-2 text-[10px] text-muted-foreground">Taxas variáveis, sem garantia de rendimento.</p>
    </div>
  );
};

type Fng = { value: number; label: string; at: number } | null;
let fngCache: { at: number; data: Fng } | null = null;
const FNG_LABELS: Record<string, string> = {
  'Extreme Fear': 'Medo extremo', Fear: 'Medo', Neutral: 'Neutro', Greed: 'Ganância', 'Extreme Greed': 'Ganância extrema',
};
const explain = (v: number) =>
  v < 25 ? 'Investidores estão muito receosos. Momentos assim costumam ter preços pressionados e mais volatilidade.'
  : v < 45 ? 'O clima é de cautela. Muita gente prefere esperar antes de comprar.'
  : v <= 55 ? 'O mercado está equilibrado, sem euforia nem pânico.'
  : v <= 75 ? 'Há otimismo no mercado. Vale atenção redobrada a entradas por impulso.'
  : 'Euforia forte. Historicamente, fases assim podem anteceder correções.';

const useFearGreed = () => {
  const [data, setData] = useState<Fng | undefined>(fngCache && Date.now() - fngCache.at < 600_000 ? fngCache.data : undefined);
  useEffect(() => {
    if (data !== undefined) return;
    let alive = true;
    fetch('https://api.alternative.me/fng/?limit=1')
      .then(r => r.json())
      .then(j => {
        const d = j?.data?.[0];
        const value = Number(d?.value);
        const out: Fng = Number.isFinite(value) ? { value, label: FNG_LABELS[d.value_classification] ?? d.value_classification, at: Number(d.timestamp) * 1000 } : null;
        fngCache = { at: Date.now(), data: out };
        if (alive) setData(out);
      })
      .catch(() => alive && setData(null));
    return () => { alive = false; };
  }, [data]);
  return data;
};

const MacroCard = () => {
  const { rate } = useUsdBrlRate();
  const fng = useFearGreed();
  return (
    <div className={shell}>
      <p className="mb-2 text-xs font-medium text-muted-foreground">Termômetro do mercado</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-[11px] text-muted-foreground">Dólar (USD/BRL)</p>
          <p className="text-sm font-semibold text-foreground">
            {rate ? `R$ ${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}` : 'Indisponível'}
          </p>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-[11px] text-muted-foreground">Medo e Ganância</p>
          <p className="text-sm font-semibold text-foreground">
            {fng === undefined ? 'Carregando' : fng ? `${fng.value} · ${fng.label}` : 'Indisponível'}
          </p>
        </div>
      </div>
      {fng && (
        <>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, fng.value))}%` }} />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{explain(fng.value)}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">Fonte: Alternative.me, {new Date(fng.at).toLocaleDateString('pt-BR')}</p>
        </>
      )}
    </div>
  );
};

export const ChatVisualCard = React.memo(({ visual }: { visual: ChatVisual }) => {
  if (visual.kind === 'compare') return <CompareCard symbols={visual.symbols} />;
  if (visual.kind === 'apy') return <ApyCard />;
  return <MacroCard />;
});
ChatVisualCard.displayName = 'ChatVisualCard';

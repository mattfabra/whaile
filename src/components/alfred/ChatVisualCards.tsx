import React from 'react';
import { FearGreedGauge } from './FearGreedGauge';
import { WealthDiagnosticCard } from './WealthDiagnosticCard';
import { IdleCashCard, RebalanceCard } from './WealthActionCards';
import { TokenStatsWidget } from '@/components/trading/market/TokenStatsWidget';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import type { ChatVisual } from '@/services/alfred/marketFocus';
import { YieldSimulationCard } from './YieldSimulationCard';
import { ThemeBasketCard } from './ThemeBasketCard';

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

const MacroCard = () => {
  const { rate } = useUsdBrlRate();
  return <div className={shell}>
    <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-border pb-2">
      <p className="text-xs text-muted-foreground">Dólar (USD/BRL)</p>
      <p className="text-sm font-semibold tabular-nums text-foreground">{rate ? `R$ ${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}` : 'Indisponível'}</p>
    </div>
    <FearGreedGauge />
  </div>;
};

export const ChatVisualCard = React.memo(({ visual }: { visual: ChatVisual }) => {
  if (visual.kind === 'simulation') return <YieldSimulationCard request={visual.request} />;
  if (visual.kind === 'theme_basket') return <ThemeBasketCard theme={visual.theme} />;
  if (visual.kind === 'wealth') return <WealthDiagnosticCard />;
  if (visual.kind === 'rebalance') return <RebalanceCard />;
  if (visual.kind === 'idle') return <IdleCashCard />;
  if (visual.kind === 'compare') return <CompareCard symbols={visual.symbols} />;
  if (visual.kind === 'apy') return <ApyCard />;
  return <MacroCard />;
});
ChatVisualCard.displayName = 'ChatVisualCard';

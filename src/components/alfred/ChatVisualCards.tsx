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
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale } from '@/lib/i18n/messages';

const shell = 'mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3';

const CompareCard = ({ symbols }: { symbols: [string, string] }) => {
  const { t } = useLanguage();
  return (
    <div className={shell}>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{t('chatVisual.compare')}</p>
      <div className="grid grid-cols-2 gap-2">
        {symbols.map(s => (
          <div key={s} className="min-w-0 overflow-hidden rounded-md bg-muted/40 p-2">
            <TokenStatsWidget symbol={s} compact />
          </div>
        ))}
      </div>
    </div>
  );
};

const ApyCard = () => {
  const { t, locale } = useLanguage();
  const fmtPct = (v: number) =>
    fillMessage(t('chatVisual.apyPct'), v.toLocaleString(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 2 }));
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
      <p className="mb-2 text-xs font-medium text-muted-foreground">{t('chatVisual.apyTitle')}</p>
      {live ? (
        <div className="grid grid-cols-2 gap-2">
          {rows.map(r => (
            <div key={r.name} className="rounded-md bg-muted/40 p-2">
              <p className="truncate text-[11px] text-muted-foreground">{r.name}</p>
              <p className="text-sm font-semibold text-foreground">{Number.isFinite(r.v) && r.v > 0 ? fmtPct(r.v) : t('common.unavailable')}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{t('chatVisual.ratesUnavailable')}</p>
      )}
      <p className="mt-2 text-[10px] text-muted-foreground">{t('chatVisual.ratesVariable')}</p>
    </div>
  );
};

const MacroCard = () => {
  const { t, locale } = useLanguage();
  const { rate } = useUsdBrlRate();
  return <div className={shell}>
    <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-border pb-2">
      <p className="text-xs text-muted-foreground">{t('chatVisual.usdBrl')}</p>
      <p className="text-sm font-semibold tabular-nums text-foreground">{rate ? `R$ ${rate.toLocaleString(intlLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 3 })}` : t('common.unavailable')}</p>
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

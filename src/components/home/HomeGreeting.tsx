import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useReducedMotion } from "motion/react";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { NumberPuff } from "@/components/ui/number-puff";
import { Skeleton } from "@/components/ui/skeleton";
import { portfolioMarketChange } from "@/utils/portfolioMarketChange";
import { readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { idleCashBriefing } from '@/services/alfred/readOnlyWealth';

const greetingByHour = () => {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
};

const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const HomeGreeting: React.FC = () => {
  const reduced = useReducedMotion();
  const { profile } = useAuth();
  const { isConnected, address, isLoadingBalance } = useUnifiedWallet();
  const analytics = React.useSyncExternalStore(subscribePortfolioAnalytics, () => readPortfolioAnalytics(address), () => null);
  const cashBriefing = isConnected && !isLoadingBalance && analytics?.complete ? idleCashBriefing(analytics.idleCash.valueBrl) : null;
  const { assets: onchainAssets, balancesReady } = useOnchainAssets();
  const { rate: brlRate } = useUsdBrlRate();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();

  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);
  const extraPositionsPrevUsd = summary.prevTotalUsd;
  const { portfolioValue, previousPortfolioValue, changeCurrentValue, isChangeReady, isReady } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
    extraPositionsPrevUsd,
    assetsReady: isConnected ? balancesReady : true,
    // Mostra o saldo líquido assim que estiver disponível; as posições são
    // incorporadas incrementalmente quando cada leitura terminar.
    extraPositionsReady: true,
    extraPositionsChangeReady: positionsReady && summary.marketChangeReady,
  });

  const name = profile?.display_name || profile?.username || "Investidor";

  const showValue = isReady && !!brlRate;
  // An incomplete baseline may stay unavailable. Do not leave a perpetual
  // loading indicator after reads have settled without usable 24h history.
  const [changeWaitElapsed, setChangeWaitElapsed] = React.useState(false);
  React.useEffect(() => {
    setChangeWaitElapsed(false);
    if (isChangeReady) return;
    const timer = window.setTimeout(() => setChangeWaitElapsed(true), 12000);
    return () => window.clearTimeout(timer);
  }, [isChangeReady, isConnected]);
  const changeLoading = !isChangeReady && !changeWaitElapsed;
  const valueBrl = portfolioValue * (brlRate || 0);
  const marketChange = isChangeReady && brlRate
    ? portfolioMarketChange(changeCurrentValue, previousPortfolioValue, brlRate)
    : null;
  const isPositive = (marketChange?.amountBrl ?? 0) >= 0;

  return (
    <div className="text-center mb-6 mt-4 space-y-2 lg:mb-8 lg:mt-2 lg:text-left">
      <div className="text-sm font-medium text-muted-foreground">
        {greetingByHour()}, {name}
      </div>
      {showValue ? (
        <>
          <span className="inline-flex items-baseline justify-center gap-1 whitespace-nowrap text-4xl font-semibold tabular-nums text-foreground lg:justify-start lg:text-5xl">
            <span>R$</span>
            <NumberPuff value={valueBrl}>
              <AnimateNumber
                value={valueBrl}
                locale="pt-BR"
                blur={3}
                duration={reduced ? 0 : 450}
                format={{ style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 }}
              />
            </NumberPuff>
          </span>
          <div className="flex min-h-5 flex-wrap items-center justify-center gap-1 lg:justify-start" aria-live="polite">
            {changeLoading ? (
              <Skeleton className="h-5 w-28 rounded-md" aria-label="Calculando variação de 24 horas" />
            ) : marketChange ? (
              <span className={`animate-in fade-in duration-200 motion-reduce:animate-none text-sm font-bold num ${isPositive ? "text-success" : "text-destructive"}`}>
                {isPositive ? "+" : ""}{formatBRL(marketChange.amountBrl)} ({isPositive ? "+" : ""}{marketChange.percent.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">Variação indisponível</span>
            )}
          </div>
          {cashBriefing && <p className="text-xs leading-relaxed text-muted-foreground">{cashBriefing}</p>}
        </>
      ) : (
        <>
          <div className="mt-2 mx-auto h-11 w-48 rounded-lg bg-muted animate-pulse lg:mx-0" aria-label="Carregando saldo" />
          <Skeleton className="mt-3 mx-auto h-5 w-28 rounded-md lg:mx-0" aria-label="Calculando variação de 24 horas" />
        </>
      )}
    </div>
  );
};

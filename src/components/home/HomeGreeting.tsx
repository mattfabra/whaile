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
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

/** Berry-style hero balance: large at rest, shrinks while scrolling the app shell. */
export const HomeGreeting: React.FC = () => {
  const reduced = useReducedMotion();
  const { profile } = useAuth();
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const { isConnected } = useUnifiedWallet();
  const { assets: onchainAssets, balancesReady } = useOnchainAssets();
  const { rate: brlRate } = useUsdBrlRate();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();
  const [shrink, setShrink] = React.useState(0);

  React.useEffect(() => {
    const scroller =
      document.querySelector<HTMLElement>(".app-shell-scroll") ||
      (document.scrollingElement as HTMLElement | null);
    if (!scroller) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = scroller.scrollTop || 0;
        setShrink(Math.min(1, Math.max(0, y / 88)));
      });
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  const formatBRL = (v: number) =>
    v.toLocaleString(numberLocale, { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
    extraPositionsReady: true,
    extraPositionsChangeReady: positionsReady && summary.marketChangeReady,
  });

  const name = profile?.display_name || profile?.username || t("home.investor");
  const showValue = isReady && !!brlRate;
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

  const scale = reduced ? 1 : 1 - shrink * 0.28;
  const translateY = reduced ? 0 : -shrink * 10;

  return (
    <div
      className="mb-5 mt-2 space-y-1 text-left lg:mb-8 lg:mt-2"
      style={{
        transform: `translateY(${translateY}px) scale(${scale})`,
        transformOrigin: "left top",
        transition: reduced ? undefined : "transform 80ms linear",
      }}
    >
      <div className="text-xs font-medium text-muted-foreground">
        {name}
      </div>
      {showValue ? (
        <>
          <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-[2.5rem] font-bold leading-none tracking-tight tabular-nums text-foreground lg:text-5xl">
            <span className="text-[0.55em] font-semibold">R$</span>
            <NumberPuff value={valueBrl}>
              <AnimateNumber
                value={valueBrl}
                locale={numberLocale}
                blur={3}
                duration={reduced ? 0 : 450}
                format={{ style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 }}
              />
            </NumberPuff>
          </span>
          <div className="flex min-h-5 flex-wrap items-center gap-1 pt-1" aria-live="polite">
            {changeLoading ? (
              <Skeleton className="h-5 w-28 rounded-md" aria-label={t("common.loading")} />
            ) : marketChange ? (
              <span className={`text-sm font-semibold tabular-nums ${isPositive ? "text-success" : "text-destructive"}`}>
                {isPositive ? "+" : ""}
                {formatBRL(marketChange.amountBrl)} ({isPositive ? "+" : ""}
                {marketChange.percent.toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                <span className="ml-1 font-normal text-muted-foreground">{t("home.lastDay")}</span>
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">{t("home.changeUnavailable")}</span>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="mt-1 h-11 w-48 rounded-lg bg-muted animate-pulse" aria-label={t("home.loadingBalance")} />
          <Skeleton className="mt-2 h-5 w-28 rounded-md" aria-label={t("common.loading")} />
        </>
      )}
    </div>
  );
};

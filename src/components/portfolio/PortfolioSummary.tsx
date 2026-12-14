import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";

import { PortfolioChartSection } from "./PortfolioChartSection";
import { AssetDistribution } from "./AssetDistribution";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs } from "@/components/ui/fluid-tabs";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import {
  usePortfolioValueHistory,
  type PortfolioHistoryPeriod,
} from "@/hooks/usePortfolioValueHistory";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useLanguage } from "@/contexts/LanguageContext";

export const PortfolioSummary = () => {
  const { t } = useLanguage();
  const [period, setPeriod] = useState<PortfolioHistoryPeriod>(30);
  const [chartTab, setChartTab] = useState("line");
  const { assets: localAssets } = useWallet();
  const { isConnected } = useUnifiedWallet();
  const {
    assets: onchainAssets,
    balancesReady,
    refresh: refreshOnchain,
  } = useOnchainAssets();
  const { transactions } = useTransactionHistory();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();

  const effectiveAssets = isConnected ? onchainAssets : localAssets;

  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);

  const { portfolioValue, setRefreshTrigger } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
    extraPositionsPrevUsd: summary.prevTotalUsd,
    extraPositionsChangeReady: positionsReady && summary.marketChangeReady,
    assetsReady: isConnected ? balancesReady : true,
    extraPositionsReady: true,
  });

  const { chartData, isLoading: isLoadingChart, refresh: refreshChartData } = usePortfolioValueHistory({
    portfolioValue,
    period,
  });

  const { handleRefresh: handleLocalRefresh, refreshPrices } = usePortfolioRefresh({
    assets: effectiveAssets,
    transactions,
    portfolioValue,
    setRefreshTrigger,
  });

  const handleRefresh = async () => {
    if (isConnected) {
      await refreshOnchain();
    }
    handleLocalRefresh();
  };

  usePortfolioEvents({
    handleRefresh,
    refreshChartData,
    refreshPrices,
    setRefreshTrigger,
  });

  const isLoading = isLoadingChart || (isConnected && !balancesReady);

  return (
    <div>
      <Tabs value={chartTab} onValueChange={setChartTab} className="mt-1 w-full">
        <FluidTabs
          label={t("portfolio.chartType")}
          className="mb-0"
          value={chartTab}
          tabs={[
            { id: "line", label: t("portfolio.chartLine") },
            { id: "distribution", label: t("portfolio.assetDistribution") },
          ]}
        />
        <TabsContent value="line">
          <PortfolioChartSection
            data={chartData}
            isLoading={isLoading}
            period={period}
            onPeriodChange={setPeriod}
          />
        </TabsContent>
        <TabsContent value="distribution" className="pt-3">
          <AssetDistribution hideTitle />
        </TabsContent>
      </Tabs>
    </div>
  );
};

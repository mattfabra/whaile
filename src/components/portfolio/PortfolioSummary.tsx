import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";

import { PortfolioChartSection } from "./PortfolioChartSection";
import { AssetDistribution } from "./AssetDistribution";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs } from "@/components/ui/fluid-tabs";
import { OnchainBalanceIndicator } from "./OnchainBalanceIndicator";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import {
  usePortfolioValueHistory,
  type PortfolioHistoryPeriod,
} from "@/hooks/usePortfolioValueHistory";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useLanguage } from "@/contexts/LanguageContext";

export const PortfolioSummary = () => {
  const { t } = useLanguage();
  const [period, setPeriod] = useState<PortfolioHistoryPeriod>(30);
  const [chartTab, setChartTab] = useState("line");
  const { assets: localAssets } = useWallet();
  // UNIFICADO: Usar useUnifiedWallet como fonte única de verdade
  const { isConnected } = useUnifiedWallet();
  // UNIFICADO: Usar useOnchainAssets que respeita a wallet ativa
  const { 
    assets: onchainAssets, 
    isLoading: isLoadingOnchain,
    balancesReady,
    lastUpdated,
    refresh: refreshOnchain 
  } = useOnchainAssets();
  const { transactions } = useTransactionHistory();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();

  // REGRA: Sempre usar assets on-chain quando conectado (qualquer wallet)
  const effectiveAssets = isConnected ? onchainAssets : localAssets;

  // Todas as posições ativas (staking + liquidez + farming + RWA + lending)
  // entram no Portfolio Value. Os tokens de investimento (bSOL/jitoSOL/syrupUSDC/kUSDC)
  // são filtrados de onchainAssets em useOnchainAssets, então precisamos
  // somá-los aqui via os hooks de posições.
  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);

  // Use the extracted calculation hook com suporte a assets on-chain
  const {
    portfolioValue,
    availableValue,
    portfolioChange,
    setRefreshTrigger
  } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
    extraPositionsPrevUsd: summary.prevTotalUsd,
    extraPositionsChangeReady: positionsReady && summary.marketChangeReady,
    assetsReady: isConnected ? balancesReady : true,
    extraPositionsReady: true,
  });

  // Real historical data from snapshots (7 / 30 / 90 dias)
  const { chartData, isLoading: isLoadingChart, refresh: refreshChartData } = usePortfolioValueHistory({
    portfolioValue,
    period,
  });

  // Use the extracted refresh hook
  const { handleRefresh: handleLocalRefresh, refreshPrices } = usePortfolioRefresh({
    assets: effectiveAssets,
    transactions,
    portfolioValue,
    setRefreshTrigger
  });

  const handleRefresh = async () => {
    if (isConnected) {
      await refreshOnchain();
    }
    handleLocalRefresh();
  };

  // Use the extracted events hook
  usePortfolioEvents({
    handleRefresh,
    refreshChartData,
    refreshPrices,
    setRefreshTrigger
  });

  const isLoading = isLoadingChart || (isConnected && !balancesReady);

  return (
    <div>
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-foreground">Gráficos</h2>
        <OnchainBalanceIndicator 
          isLoading={isLoadingOnchain}
          lastUpdated={lastUpdated}
          onRefresh={refreshOnchain}
        />
      </div>
      <Tabs value={chartTab} onValueChange={setChartTab} className="mt-3 w-full">
        <FluidTabs
          label="Tipo de gráfico"
          className="mb-0"
          value={chartTab}
          tabs={[
            { id: "line", label: "Gráfico de linha" },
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

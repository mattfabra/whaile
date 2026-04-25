import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { OnchainBalanceIndicator } from "./OnchainBalanceIndicator";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";

export const PortfolioSummary = () => {
  const { assets: localAssets } = useWallet();
  // 🔒 UNIFICADO: Usar useUnifiedWallet como fonte única de verdade
  const { isConnected, walletType } = useUnifiedWallet();
  // 🔒 UNIFICADO: Usar useOnchainAssets que respeita a wallet ativa
  const { 
    assets: onchainAssets, 
    isLoading: isLoadingOnchain,
    lastUpdated,
    refresh: refreshOnchain 
  } = useOnchainAssets();
  const { transactions } = useTransactionHistory();
  const { summary } = usePositionsSnapshot();

  // 🔒 REGRA: Sempre usar assets on-chain quando conectado (qualquer wallet)
  const effectiveAssets = isConnected ? onchainAssets : localAssets;

  // Liquidez + farming entram no Portfolio Value (não saem!)
  const extraPositionsUsd = (summary?.liquidityCurrentUsd || 0) + (summary?.farmingCurrentUsd || 0);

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
  });

  // Use the updated chart data hook with real data
  const { chartData, isLoadingChart } = usePortfolioChartData({
    assets: effectiveAssets,
    transactions,
    portfolioValue
  });

  // Use the extracted refresh hook
  const { handleRefresh: handleLocalRefresh, refreshPrices, refreshChartData } = usePortfolioRefresh({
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

  // Format the portfolio values to Brazilian number format
  const formattedPortfolioValue = formatBrazilianCurrency(portfolioValue);
  const formattedAvailableValue = formatBrazilianCurrency(availableValue);
  const lockedValue = portfolioValue - availableValue;

  const isLoading = isLoadingChart || isLoadingOnchain;

  return (
    <div>
      <div className="mb-4">
        <OnchainBalanceIndicator 
          isLoading={isLoadingOnchain}
          lastUpdated={lastUpdated}
          onRefresh={refreshOnchain}
        />
      </div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleRefresh}
        isLoading={isLoading}
        formattedPortfolioValue={formattedPortfolioValue}
        availableValue={availableValue}
        formattedAvailableValue={formattedAvailableValue}
        lockedValue={lockedValue}
      />
      <PortfolioChartSection data={chartData} isLoading={isLoading} />
    </div>
  );
};

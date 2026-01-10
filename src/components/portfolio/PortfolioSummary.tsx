
import { useWallet } from "@/contexts/WalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useOnchainBalance } from "@/hooks/useOnchainBalance";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { OnchainBalanceIndicator } from "./OnchainBalanceIndicator";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";

export const PortfolioSummary = () => {
  const { assets: localAssets } = useWallet();
  const { isConnected } = useWalletConnection();
  const { 
    assets: onchainAssets, 
    totalValue: onchainTotalValue, 
    isLoading: isLoadingOnchain,
    lastUpdated,
    refresh: refreshOnchain 
  } = useOnchainBalance();
  const { transactions } = useTransactionHistory();
  
  // Usar saldos on-chain quando conectado, senão usar local (que agora é zero)
  const effectiveAssets = isConnected ? onchainAssets : localAssets;
  
  // Use the extracted calculation hook
  const {
    portfolioValue: localPortfolioValue,
    availableValue: localAvailableValue,
    portfolioChange,
    setRefreshTrigger
  } = usePortfolioCalculations();

  // Valor do portfolio: on-chain quando conectado
  const portfolioValue = isConnected ? onchainTotalValue : localPortfolioValue;
  const availableValue = isConnected ? onchainTotalValue : localAvailableValue;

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

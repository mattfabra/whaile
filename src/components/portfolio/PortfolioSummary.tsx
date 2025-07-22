
import { useWallet } from "@/contexts/WalletContext";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { transactions } = useTransactionHistory();
  
  // Use the extracted calculation hook
  const {
    portfolioValue,
    availableValue,
    portfolioChange,
    setRefreshTrigger
  } = usePortfolioCalculations();

  // Use the updated chart data hook with real data
  const { chartData, isLoadingChart } = usePortfolioChartData({
    assets,
    transactions,
    portfolioValue
  });

  // Use the extracted refresh hook
  const { handleRefresh, refreshPrices, refreshChartData } = usePortfolioRefresh({
    assets,
    transactions,
    portfolioValue,
    setRefreshTrigger
  });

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

  return (
    <div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleRefresh}
        isLoading={isLoadingChart}
        formattedPortfolioValue={formattedPortfolioValue}
        availableValue={availableValue}
        formattedAvailableValue={formattedAvailableValue}
        lockedValue={lockedValue}
      />
      <PortfolioChartSection data={chartData} isLoading={isLoadingChart} />
    </div>
  );
};

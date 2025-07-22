
import { useWallet } from "@/contexts/WalletContext";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { usePortfolioChartOptimized } from "./hooks/usePortfolioChartOptimized";
import { usePortfolioDataValidator } from "./hooks/usePortfolioDataValidator";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

export const PortfolioSummaryOptimized = () => {
  const { assets, stakingPositions, lendingPositions } = useWallet();
  const { transactions } = useTransactionHistory();
  const { prices } = useCryptoPrices();
  
  // Use the extracted calculation hook
  const {
    portfolioValue,
    availableValue,
    portfolioChange,
    setRefreshTrigger
  } = usePortfolioCalculations();

  // Validate portfolio data integrity
  usePortfolioDataValidator({
    assets,
    portfolioValue,
    stakingPositions,
    lendingPositions,
    prices
  });

  // Use the optimized chart hook
  const { chartData, isLoading: isLoadingChart, refreshChart, trend } = usePortfolioChartOptimized({
    portfolioValue,
    assets,
    transactions
  });

  // Use the extracted refresh hook
  const { handleRefresh } = usePortfolioRefresh({
    assets,
    transactions,
    portfolioValue,
    setRefreshTrigger
  });

  // Enhanced refresh that includes chart refresh
  const handleFullRefresh = () => {
    console.log("🔄 Full portfolio refresh triggered");
    handleRefresh();
    refreshChart();
  };

  // Use the extracted events hook
  usePortfolioEvents({
    handleRefresh: handleFullRefresh,
    refreshChartData: refreshChart,
    refreshPrices: () => {}, // Will be handled by refresh hook
    setRefreshTrigger
  });

  // Format the portfolio values to Brazilian number format
  const formattedPortfolioValue = formatBrazilianCurrency(portfolioValue);
  const formattedAvailableValue = formatBrazilianCurrency(availableValue);
  const lockedValue = portfolioValue - availableValue;

  console.log("📊 PortfolioSummary render:", {
    portfolioValue,
    chartDataPoints: chartData.length,
    isLoadingChart,
    trend
  });

  return (
    <div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleFullRefresh}
        isLoading={isLoadingChart}
        formattedPortfolioValue={formattedPortfolioValue}
        availableValue={availableValue}
        formattedAvailableValue={formattedAvailableValue}
        lockedValue={lockedValue}
      />
      <PortfolioChartSection data={chartData} isLoading={isLoadingChart} />
      
      {/* Debug info in development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-2 p-2 bg-muted/50 rounded text-xs text-muted-foreground">
          📊 Debug: {chartData.length} pontos | Valor: R$ {portfolioValue.toFixed(2)} | 
          Trend: {trend.isPositive ? '📈' : '📉'} {trend.change.toFixed(2)}%
        </div>
      )}
    </div>
  );
};

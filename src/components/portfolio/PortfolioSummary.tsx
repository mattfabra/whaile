
import { useWallet } from "@/contexts/WalletContext";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { useRealPortfolioHistory } from "./hooks/useRealPortfolioHistory";
import { usePortfolioDataValidator } from "./hooks/usePortfolioDataValidator";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { PortfolioLineChartElegant } from "./PortfolioLineChartElegant";
import { useEffect } from "react";

export const PortfolioSummary = () => {
  const { assets, stakingPositions, lendingPositions } = useWallet();
  const { transactions } = useTransactionHistory();
  const { prices } = useCryptoPrices();
  
  // Limpar cache ao carregar o componente
  useEffect(() => {
    console.log("🧹 Limpando cache do portfolio...");
    
    // Limpar localStorage relacionado ao gráfico
    const keysToRemove = [
      'portfolio_chart_data',
      'portfolio_chart_timestamp', 
      'portfolio_transaction_digest'
    ];
    
    keysToRemove.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
        console.log(`🗑️ Cache removido: ${key}`);
      }
    });
  }, []);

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

  // Use the real portfolio history hook
  const { 
    chartData, 
    isLoading: isLoadingChart, 
    refreshChart,
    hasTransactions,
    firstTransactionDate
  } = useRealPortfolioHistory({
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

  console.log("📊 PortfolioSummary render - USANDO LINECHART ELEGANTE:", {
    portfolioValue,
    chartDataPoints: chartData.length,
    isLoadingChart,
    hasTransactions,
    firstTransactionDate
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
      
      <div className="h-[200px] w-full mt-4 rounded-lg overflow-hidden border border-border/50">
        <PortfolioLineChartElegant 
          data={chartData} 
          isLoading={isLoadingChart}
          hasTransactions={hasTransactions}
        />
      </div>
    </div>
  );
};


import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect, useCallback } from "react";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { DAYS_TO_SHOW } from '@/utils/portfolio/constants';

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const { transactions } = useTransactionHistory();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Calculate current value and 24h change with more accuracy
  useEffect(() => {
    if (prices.length > 0 && assets.length > 0) {
      console.log("Recalculating portfolio value with assets:", assets);
      
      let totalValue = 0;
      let previousTotalValue = 0;
      
      assets.forEach(asset => {
        // Skip assets with zero or nearly zero balance
        if (asset.amount <= 0.000001) return;
        
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        if (priceData) {
          const currentPrice = priceData.price;
          totalValue += asset.amount * currentPrice;
          const change24h = priceData.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
        } else if (asset.symbol.toUpperCase() === "USDT") {
          totalValue += asset.amount;
          previousTotalValue += asset.amount;
        } else {
          totalValue += asset.value;
          previousTotalValue += asset.value;
        }
      });
      
      const percentChange = previousTotalValue > 0
        ? ((totalValue - previousTotalValue) / previousTotalValue) * 100
        : 0;
        
      console.log("Portfolio calculation complete:", {
        totalValue,
        previousTotalValue,
        percentChange
      });
      
      setPortfolioValue(totalValue);
      setPortfolioChange(percentChange);
    } else if (assets.length === 0) {
      console.log("No assets, resetting portfolio value to 0");
      setPortfolioValue(0);
      setPortfolioChange(0);
    }
  }, [prices, assets, refreshTrigger]);

  // Use the extracted chart data hook
  const { chartData, isLoadingChart, refreshChartData } = usePortfolioChartData({
    assets,
    transactions,
    portfolioValue
  });

  // Manual refresh handler, triggers chart data + price refresh
  const handleRefresh = useCallback(() => {
    console.log("=== Full portfolio refresh requested ===");
    refreshChartData();
    refreshPrices();
    setRefreshTrigger(prev => prev + 1);
  }, [refreshChartData, refreshPrices]);

  return (
    <div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleRefresh}
        isLoading={isLoadingChart}
      />
      <PortfolioChartSection data={chartData} isLoading={isLoadingChart} />
    </div>
  );
};

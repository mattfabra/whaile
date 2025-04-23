
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect, useCallback } from "react";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { DAYS_TO_SHOW } from '@/utils/portfolio/constants';

// Helper for Brazilian number formatting
const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
};

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const { transactions } = useTransactionHistory();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Improved calculation for portfolio value and 24h change
  useEffect(() => {
    if (Array.isArray(prices) && prices.length > 0) {
      console.log("Recalculating portfolio value with assets:", assets);
      
      let totalValue = 0;
      let previousTotalValue = 0;
      
      // Filter out assets with zero or nearly zero balance first
      // Use a smaller threshold for dust calculation
      const DUST_THRESHOLD = 0.00001;
      const nonZeroAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
      
      nonZeroAssets.forEach(asset => {
        // Handle USDT separately with 1:1 value
        if (asset.symbol.toUpperCase() === "USDT") {
          totalValue += asset.amount;
          previousTotalValue += asset.amount;
          console.log(`USDT: ${asset.amount} = $${asset.amount}`);
          return;
        }
        
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        if (priceData) {
          const currentPrice = priceData.price;
          // Calculate asset value based on current amount and price
          const assetValue = asset.amount * currentPrice;
          totalValue += assetValue;
          
          // Calculate previous value based on 24h change
          // Use change24h if available, otherwise assume no change
          const change24h = priceData.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
          
          console.log(`Asset ${asset.symbol}: ${asset.amount} * $${currentPrice} = $${assetValue}`);
        } else {
          console.log(`No price data for ${asset.symbol}, using a placeholder value.`);
        }
      });
      
      const percentChange = previousTotalValue > 0
        ? ((totalValue - previousTotalValue) / previousTotalValue) * 100
        : 0;
        
      console.log("Portfolio calculation complete:", {
        nonZeroAssets: nonZeroAssets.length,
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

  // Format the portfolio value to Brazilian number format
  const formattedPortfolioValue = formatBrazilianCurrency(portfolioValue);

  // Listen for portfolio updates from other components
  useEffect(() => {
    const handlePortfolioUpdated = () => {
      console.log("Portfolio update event received, refreshing data");
      handleRefresh();
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
    };
  }, [handleRefresh]);

  return (
    <div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleRefresh}
        isLoading={isLoadingChart}
        formattedPortfolioValue={formattedPortfolioValue}
      />
      <PortfolioChartSection data={chartData} isLoading={isLoadingChart} />
    </div>
  );
};

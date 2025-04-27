
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect, useCallback } from "react";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioChartSection } from "./PortfolioChartSection";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioChartData } from "./hooks/usePortfolioChartData";
import { DAYS_TO_SHOW } from '@/utils/portfolio/constants';
import { DUST_THRESHOLD } from "@/constants/wallet";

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

  // Improved calculation for portfolio value and 24h change with stricter dust filtering
  useEffect(() => {
    if (Array.isArray(prices) && prices.length > 0) {
      console.log("Recalculating portfolio value with assets:", assets);
      
      let totalValue = 0;
      let previousTotalValue = 0;
      
      // Filter out assets with zero or nearly zero balance first
      // Use centralized constant for dust calculation
      const nonZeroAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
      
      // Log the filtered assets for debugging
      console.log("Assets used for portfolio calculation:", 
        nonZeroAssets.map(a => ({ symbol: a.symbol, amount: a.amount })));
      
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

  // Enhanced refresh handler for a more comprehensive refresh
  const handleRefresh = useCallback(() => {
    console.log("=== Full portfolio refresh requested ===");
    
    // Clear cached chart data to force complete recalculation
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // First refresh the price data
    refreshPrices();
    
    // Then trigger chart data refresh
    refreshChartData();
    
    // Finally increment the refresh trigger to force portfolio value recalculation
    setRefreshTrigger(prev => prev + 1);
    
    // Broadcast an event that a manual portfolio refresh was requested
    const manualRefreshEvent = new CustomEvent('portfolio-value-refresh', {
      detail: { timestamp: Date.now() }
    });
    window.dispatchEvent(manualRefreshEvent);
  }, [refreshChartData, refreshPrices]);

  // Format the portfolio value to Brazilian number format
  const formattedPortfolioValue = formatBrazilianCurrency(portfolioValue);

  // Enhanced portfolio update listener
  useEffect(() => {
    const handlePortfolioUpdated = (event: Event) => {
      console.log("Portfolio update event received in PortfolioSummary component");
      
      // If this is a swap operation, do a more thorough refresh
      if (event instanceof CustomEvent && 
          (event.detail?.source === 'swap-operation-complete' || 
           event.detail?.source === 'swap-operation' ||
           event.detail?.source === 'swap-forced-removal')) {
        console.log("Swap operation detected in PortfolioSummary, performing thorough refresh");
        
        // Clear chart cache for swap operations
        localStorage.removeItem('portfolio_chart_data');
        localStorage.removeItem('portfolio_chart_timestamp');
        
        // Immediate refresh
        refreshPrices();
        refreshChartData();
        setRefreshTrigger(prev => prev + 1);
        
        // Then do another refresh after a delay
        setTimeout(() => {
          console.log("Delayed refresh in PortfolioSummary after swap");
          refreshPrices();
          setRefreshTrigger(prev => prev + 1);
          
          // Final refresh with longer delay
          setTimeout(() => {
            console.log("Final refresh in PortfolioSummary after swap");
            refreshChartData();
            setRefreshTrigger(prev => prev + 2);
          }, 300);
        }, 100);
      } else {
        // Standard refresh for other operations
        handleRefresh();
      }
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    window.addEventListener('portfolio-emergency-update', handlePortfolioUpdated);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
      window.removeEventListener('portfolio-emergency-update', handlePortfolioUpdated);
    };
  }, [handleRefresh, refreshChartData, refreshPrices]);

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

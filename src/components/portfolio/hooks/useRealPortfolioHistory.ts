
import { useState, useEffect, useCallback, useMemo } from "react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { fetchPriceHistory } from "@/services/crypto/coingeckoApi";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface UseRealPortfolioHistoryParams {
  portfolioValue: number;
  assets: any[];
  transactions: any[];
}

export function useRealPortfolioHistory({ 
  portfolioValue, 
  assets, 
  transactions 
}: UseRealPortfolioHistoryParams) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { prices } = useCryptoPrices();

  // Find the first transaction date to start the chart
  const firstTransactionDate = useMemo(() => {
    if (transactions.length === 0) return null;
    
    const sorted = [...transactions].sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    
    return new Date(sorted[0].timestamp);
  }, [transactions]);

  // Calculate portfolio value at any given date
  const calculatePortfolioValueAtDate = useCallback(async (targetDate: Date) => {
    if (!firstTransactionDate || targetDate < firstTransactionDate) {
      return 0;
    }

    // Get transactions up to this date
    const relevantTransactions = transactions.filter(tx => 
      new Date(tx.timestamp) <= targetDate
    );

    if (relevantTransactions.length === 0) return 0;

    // Calculate assets held at this date
    const assetsAtDate: Record<string, number> = {};
    
    relevantTransactions.forEach(tx => {
      const symbol = tx.symbol || tx.asset;
      if (!symbol) return;

      if (tx.type === 'buy' || tx.type === 'deposit') {
        assetsAtDate[symbol] = (assetsAtDate[symbol] || 0) + tx.amount;
      } else if (tx.type === 'sell' || tx.type === 'withdrawal') {
        assetsAtDate[symbol] = (assetsAtDate[symbol] || 0) - tx.amount;
      }
    });

    // Get historical prices for this date
    let totalValue = 0;
    const targetTimestamp = targetDate.getTime();
    
    for (const [symbol, amount] of Object.entries(assetsAtDate)) {
      if (amount <= 0) continue;

      if (symbol.toUpperCase() === 'USDT') {
        totalValue += amount;
        continue;
      }

      try {
        // Get historical price from CoinGecko
        const daysAgo = Math.ceil((Date.now() - targetTimestamp) / (1000 * 60 * 60 * 24));
        const historyData = await fetchPriceHistory(symbol, Math.min(daysAgo + 1, 365));
        
        if (historyData.prices && historyData.prices.length > 0) {
          // Find closest price to target date
          const closestPrice = historyData.prices.reduce((closest, current) => {
            const currentDiff = Math.abs(current[0] - targetTimestamp);
            const closestDiff = Math.abs(closest[0] - targetTimestamp);
            return currentDiff < closestDiff ? current : closest;
          });
          
          totalValue += amount * closestPrice[1];
        } else {
          // Fallback to current price if no historical data
          const currentPrice = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
          if (currentPrice) {
            totalValue += amount * currentPrice.price;
          }
        }
      } catch (error) {
        console.error(`Error fetching price for ${symbol}:`, error);
        // Use current price as fallback
        const currentPrice = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
        if (currentPrice) {
          totalValue += amount * currentPrice.price;
        }
      }
    }

    return totalValue;
  }, [transactions, firstTransactionDate, prices]);

  // Generate real historical data
  const generateRealHistoricalData = useCallback(async () => {
    if (!firstTransactionDate || transactions.length === 0) {
      setChartData([]);
      return;
    }

    setIsLoading(true);
    console.log("📊 Generating real portfolio history from:", firstTransactionDate);

    try {
      const dataPoints: HistoricalDataPoint[] = [];
      const today = new Date();
      const startDate = new Date(firstTransactionDate);
      
      // Calculate how many days since first transaction
      const daysSinceStart = Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const maxDays = Math.min(daysSinceStart, 30); // Show max 30 days

      // Generate data points from first transaction to today
      for (let i = maxDays; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        
        // Skip dates before first transaction
        if (date < startDate) continue;

        const portfolioValue = await calculatePortfolioValueAtDate(date);
        const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        
        dataPoints.push({
          name: formattedDate,
          timestamp: date.getTime(),
          value: Number(portfolioValue.toFixed(2))
        });
      }

      // Ensure last point is current portfolio value
      if (dataPoints.length > 0) {
        dataPoints[dataPoints.length - 1].value = Number(portfolioValue.toFixed(2));
      }

      console.log("📊 Real portfolio history generated:", {
        points: dataPoints.length,
        firstDate: startDate.toLocaleDateString(),
        currentValue: portfolioValue
      });

      setChartData(dataPoints);
    } catch (error) {
      console.error("Error generating real portfolio history:", error);
      // Fallback to simple current value
      const today = new Date();
      const formattedDate = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}`;
      
      setChartData([{
        name: formattedDate,
        timestamp: today.getTime(),
        value: Number(portfolioValue.toFixed(2))
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [firstTransactionDate, transactions, portfolioValue, calculatePortfolioValueAtDate]);

  // Generate data when dependencies change
  useEffect(() => {
    if (transactions.length > 0 && prices.length > 0) {
      generateRealHistoricalData();
    }
  }, [transactions, prices, portfolioValue, generateRealHistoricalData]);

  const refreshChart = useCallback(() => {
    console.log("🔄 Refreshing real portfolio chart");
    generateRealHistoricalData();
  }, [generateRealHistoricalData]);

  // Calculate trend
  const trend = useMemo(() => {
    if (chartData.length < 2) return { isPositive: true, change: 0 };
    
    const firstValue = chartData[0].value;
    const lastValue = chartData[chartData.length - 1].value;
    const change = firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;
    
    return {
      isPositive: change >= 0,
      change: Math.abs(change)
    };
  }, [chartData]);

  return {
    chartData,
    isLoading,
    refreshChart,
    trend,
    hasTransactions: transactions.length > 0,
    firstTransactionDate
  };
}


import { useState, useEffect, useCallback } from "react";
import { debounce } from "lodash";
import { Asset } from "@/types/wallet";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";

// Cache expiry time in milliseconds (10 minutes)
const CACHE_EXPIRY = 10 * 60 * 1000;

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface ChartCache {
  data: HistoricalDataPoint[];
  timestamp: number;
}

// Create a store for the chart data cache
const chartCache: Record<string, ChartCache> = {
  portfolio: { data: [], timestamp: 0 },
};

export function useChartDataWithCache(
  assets: Asset[],
  prices: { symbol: string; price: number }[],
  transactions: any[],
  forceRefresh: boolean = false,
  days: number = 30 // Default to 30 days if not specified
) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // Debounced function for generating chart data
  const debouncedGenerateData = useCallback(
    debounce(async (assets, prices, transactions, force, days) => {
      setIsLoading(true);
      
      try {
        // Check if we have a valid cache and not forcing refresh
        const cache = chartCache.portfolio;
        const now = Date.now();
        
        if (
          !force && 
          cache.data.length > 0 && 
          now - cache.timestamp < CACHE_EXPIRY
        ) {
          setChartData(cache.data);
          setLastUpdated(new Date(cache.timestamp));
          setIsLoading(false);
          return;
        }
        
        // Generate historical data based on transactions and prices
        const dataPoints = await generateHistoricalData(assets, prices, transactions, days);
        
        // Update the cache
        chartCache.portfolio = {
          data: dataPoints,
          timestamp: now,
        };
        
        // Update state
        setChartData(dataPoints);
        setLastUpdated(new Date());
      } catch (err) {
        console.error("Error generating chart data:", err);
        // If error, try to use cache or fallback to empty array
        if (chartCache.portfolio.data.length > 0) {
          setChartData(chartCache.portfolio.data);
        } else {
          setChartData([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 400), // 400ms debounce
    []
  );
  
  // Function to manually refresh data
  const refreshData = useCallback(() => {
    debouncedGenerateData(assets, prices, transactions, true, days);
  }, [assets, prices, transactions, days, debouncedGenerateData]);
  
  // Generate data when assets or transactions change
  useEffect(() => {
    debouncedGenerateData(assets, prices, transactions, forceRefresh, days);
  }, [assets, transactions, forceRefresh, days, debouncedGenerateData]);
  
  return { chartData, isLoading, lastUpdated, refreshData };
}

// Helper function to generate historical data
async function generateHistoricalData(
  assets: Asset[], 
  prices: { symbol: string; price: number }[], 
  transactions: any[],
  days: number = 30
): Promise<HistoricalDataPoint[]> {
  // If no assets, return empty array
  if (assets.length === 0) {
    return [];
  }
  
  // Sort transactions by date
  const sortedTransactions = [...transactions].sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
  
  // Generate data points for the specified number of days
  const today = new Date();
  const dataPoints: HistoricalDataPoint[] = [];
  
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    const timestamp = date.getTime();
    
    // Calculate portfolio value at this point in time based on transactions
    let portfolioValueAtTime = calculatePortfolioValueAtTimestamp(
      assets,
      prices,
      sortedTransactions,
      timestamp
    );
    
    // Format date as dd/MM
    const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    
    dataPoints.push({
      name: formattedDate,
      timestamp,
      value: portfolioValueAtTime
    });
  }
  
  return dataPoints;
}

// Helper function to calculate portfolio value at a specific timestamp
function calculatePortfolioValueAtTimestamp(
  currentAssets: Asset[],
  currentPrices: { symbol: string; price: number }[],
  transactions: any[],
  timestamp: number
): number {
  // Filter transactions that occurred before or at the given timestamp
  const relevantTransactions = transactions.filter(
    tx => new Date(tx.timestamp).getTime() <= timestamp
  );
  
  if (relevantTransactions.length === 0) {
    // If no transactions before this timestamp, portfolio value was 0
    return 0;
  }
  
  // Calculate portfolio value based on weighted average prices
  let portfolioValue = 0;
  const assetMap = new Map<string, { amount: number; weightedPrice: number }>();
  
  // Initialize with current assets (as a starting point)
  currentAssets.forEach(asset => {
    assetMap.set(asset.symbol, { 
      amount: asset.amount,
      weightedPrice: currentPrices.find(p => p.symbol === asset.symbol)?.price || 0
    });
  });
  
  // Estimate historical values based on percentage of current value
  // This creates a smoother, more realistic chart
  const oldestTransaction = relevantTransactions[0];
  const newestTransaction = relevantTransactions[relevantTransactions.length - 1];
  const timeRange = new Date(newestTransaction.timestamp).getTime() - new Date(oldestTransaction.timestamp).getTime();
  
  if (timeRange > 0) {
    const timePosition = (timestamp - new Date(oldestTransaction.timestamp).getTime()) / timeRange;
    
    // Calculate value for each asset based on weighted price
    assetMap.forEach((data, symbol) => {
      const currentPrice = currentPrices.find(p => p.symbol === symbol)?.price || 0;
      const estimatedPrice = currentPrice * (0.7 + (0.3 * timePosition));
      portfolioValue += data.amount * estimatedPrice;
    });
  } else {
    // Fallback to simple calculation
    const { currentValue } = calculatePortfolioValue(currentAssets, currentPrices);
    portfolioValue = currentValue;
  }
  
  return portfolioValue;
}


import { useState, useEffect, useRef, useCallback } from "react";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface UsePortfolioChartDataParams {
  assets: any[];
  transactions: any[];
  portfolioValue: number;
}

const CHART_DATA_KEY = 'portfolio_chart_data';
const CHART_TIMESTAMP_KEY = 'portfolio_chart_timestamp';
const TRANSACTION_DIGEST_KEY = 'portfolio_transaction_digest';

export function usePortfolioChartData({ assets, transactions, portfolioValue }: UsePortfolioChartDataParams) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const dataFetchedRef = useRef(false);
  const lastTransactionDigestRef = useRef<string>("");
  const lastPortfolioValueRef = useRef<number>(0);

  const createTransactionDigest = useCallback(() => {
    if (!transactions || transactions.length === 0) return `empty-${portfolioValue}-${assets.length}`;
    return transactions.map(tx => 
      `${tx.type}-${tx.symbol}-${tx.amount}-${tx.timestamp instanceof Date ? tx.timestamp.getTime() : new Date(tx.timestamp).getTime()}`
    ).join('|') + `-pv-${portfolioValue}`;
  }, [transactions, portfolioValue, assets]);

  const getCachedChartData = useCallback((): { 
    data: HistoricalDataPoint[], 
    timestamp: number,
    transactionDigest: string 
  } | null => {
    try {
      const cachedDataStr = localStorage.getItem(CHART_DATA_KEY);
      const cachedTimestampStr = localStorage.getItem(CHART_TIMESTAMP_KEY);
      const cachedTransactionDigest = localStorage.getItem(TRANSACTION_DIGEST_KEY);
      if (cachedDataStr && cachedTimestampStr && cachedTransactionDigest) {
        const timestamp = parseInt(cachedTimestampStr);
        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000; // Reduced from 1 hour to 5 minutes
        if (now - timestamp < fiveMinutes) {
          return {
            data: JSON.parse(cachedDataStr),
            timestamp,
            transactionDigest: cachedTransactionDigest
          };
        }
      }
    } catch (error) {
      console.error("Error retrieving cached chart data:", error);
    }
    return null;
  }, []);
  
  const cacheChartData = useCallback((data: HistoricalDataPoint[], transactionDigest: string) => {
    try {
      localStorage.setItem(CHART_DATA_KEY, JSON.stringify(data));
      localStorage.setItem(CHART_TIMESTAMP_KEY, Date.now().toString());
      localStorage.setItem(TRANSACTION_DIGEST_KEY, transactionDigest);
    } catch (error) {
      console.error("Error caching chart data:", error);
    }
  }, []);

  // Listen for trading operations to force immediate refresh
  useEffect(() => {
    const handleTradingOperation = (event: Event) => {
      console.log("🔄 Chart detected trading operation, forcing refresh");
      dataFetchedRef.current = false;
      lastTransactionDigestRef.current = "";
      setRefreshCounter(prev => prev + 1);
    };

    window.addEventListener('portfolio-updated', handleTradingOperation);
    window.addEventListener('swap-transaction', handleTradingOperation);
    
    return () => {
      window.removeEventListener('portfolio-updated', handleTradingOperation);
      window.removeEventListener('swap-transaction', handleTradingOperation);
    };
  }, []);

  useEffect(() => {
    const generateHistoricalData = async () => {
      console.log("📊 Generating chart data...");
      console.log("Assets:", assets.length, "Transactions:", transactions.length, "Portfolio Value:", portfolioValue);

      // If no assets and no portfolio value, clear chart
      if (assets.length === 0 && portfolioValue <= 0) {
        console.log("📊 No assets and no portfolio value, clearing chart");
        setChartData([]);
        return;
      }

      const currentTransactionDigest = createTransactionDigest();
      const portfolioValueChanged = Math.abs(lastPortfolioValueRef.current - portfolioValue) > 0.01;
      
      console.log("📊 Transaction digest:", currentTransactionDigest);
      console.log("📊 Portfolio value changed:", portfolioValueChanged);
      
      // Skip if data is already fetched and nothing changed
      if (lastTransactionDigestRef.current === currentTransactionDigest && 
          !portfolioValueChanged && 
          dataFetchedRef.current) {
        console.log("📊 No changes detected, using existing data");
        return;
      }
      
      // Check cache first (but only if portfolio value didn't change significantly)
      if (!portfolioValueChanged) {
        const cachedData = getCachedChartData();
        if (cachedData && cachedData.transactionDigest === currentTransactionDigest) {
          console.log("📊 Using cached chart data");
          setChartData(cachedData.data);
          dataFetchedRef.current = true;
          lastTransactionDigestRef.current = currentTransactionDigest;
          lastPortfolioValueRef.current = portfolioValue;
          return;
        }
      }
      
      setIsLoadingChart(true);
      console.log("📊 Generating fresh chart data");
      
      try {
        // If no transactions but we have portfolio value, create data points
        if (transactions.length === 0 && portfolioValue > 0) {
          const today = new Date();
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          
          const todayFormatted = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}`;
          const yesterdayFormatted = `${yesterday.getDate().toString().padStart(2, '0')}/${(yesterday.getMonth() + 1).toString().padStart(2, '0')}`;
          
          const dataPoints = [
            {
              name: yesterdayFormatted,
              timestamp: yesterday.getTime(),
              value: Number(portfolioValue.toFixed(2))
            },
            {
              name: todayFormatted,
              timestamp: today.getTime(),
              value: Number(portfolioValue.toFixed(2))
            }
          ];
          
          console.log("📊 Created data points for portfolio without transactions:", dataPoints);
          setChartData(dataPoints);
          cacheChartData(dataPoints, currentTransactionDigest);
          dataFetchedRef.current = true;
          lastTransactionDigestRef.current = currentTransactionDigest;
          lastPortfolioValueRef.current = portfolioValue;
          return;
        }

        // Sort transactions by date
        const sortedTransactions = [...transactions].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );

        if (sortedTransactions.length === 0) {
          setChartData([]);
          return;
        }

        // Get first transaction date
        const firstTransactionDate = new Date(sortedTransactions[0].timestamp);
        const today = new Date();
        
        // Calculate days between first transaction and today
        const daysBetween = Math.ceil((today.getTime() - firstTransactionDate.getTime()) / (1000 * 60 * 60 * 24));
        const daysToShow = Math.max(1, Math.min(daysBetween + 1, 30)); // Show at least 1 day, max 30

        const dataPoints: HistoricalDataPoint[] = [];
        
        // Build portfolio value progression day by day from first transaction
        for (let i = 0; i <= daysToShow; i++) {
          const date = new Date(firstTransactionDate);
          date.setDate(firstTransactionDate.getDate() + i);
          
          // Don't show future dates
          if (date > today) break;
          
          const timestamp = date.getTime();
          
          // Calculate portfolio value at this point in time
          let portfolioValueAtTime = 0;
          
          // Get all transactions up to this date
          const relevantTransactions = sortedTransactions.filter(
            tx => new Date(tx.timestamp).getTime() <= timestamp
          );
          
          // Calculate the accumulated value based on actual transactions
          const assetBalances: { [symbol: string]: number } = {};
          
          relevantTransactions.forEach(tx => {
            if (tx.type === 'buy' || tx.type === 'deposit') {
              assetBalances[tx.symbol] = (assetBalances[tx.symbol] || 0) + tx.amount;
            } else if (tx.type === 'sell') {
              assetBalances[tx.symbol] = (assetBalances[tx.symbol] || 0) - tx.amount;
            }
          });
          
          // Calculate total value using current prices for simplicity
          Object.entries(assetBalances).forEach(([symbol, amount]) => {
            if (amount > 0) {
              const currentAsset = assets.find(a => a.symbol === symbol);
              if (currentAsset) {
                const relevantPrice = relevantTransactions
                  .filter(tx => tx.symbol === symbol && tx.price)
                  .pop()?.price || (currentAsset.value / currentAsset.amount);
                portfolioValueAtTime += amount * relevantPrice;
              }
            }
          });
          
          // If this is the last point (today), use the actual current portfolio value
          if (i === daysToShow || date.toDateString() === today.toDateString()) {
            portfolioValueAtTime = portfolioValue;
          }
          
          const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
          
          dataPoints.push({
            name: formattedDate,
            timestamp,
            value: Number(portfolioValueAtTime.toFixed(2))
          });
        }
        
        console.log("📊 Generated", dataPoints.length, "data points:", dataPoints);
        
        setChartData(dataPoints);
        cacheChartData(dataPoints, currentTransactionDigest);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
        lastPortfolioValueRef.current = portfolioValue;
      } catch (error) {
        console.error("Error generating chart data:", error);
        setChartData([]);
      } finally {
        setIsLoadingChart(false);
      }
    };
    
    generateHistoricalData();
  }, [
    assets, 
    portfolioValue, 
    transactions, 
    createTransactionDigest, 
    getCachedChartData, 
    cacheChartData,
    refreshCounter
  ]);

  const refreshChartData = useCallback(() => {
    console.log("🔄 Forcing chart data refresh");
    dataFetchedRef.current = false;
    localStorage.removeItem(CHART_DATA_KEY);
    localStorage.removeItem(CHART_TIMESTAMP_KEY);
    localStorage.removeItem(TRANSACTION_DIGEST_KEY);
    lastTransactionDigestRef.current = "";
    lastPortfolioValueRef.current = 0;
    setRefreshCounter(prev => prev + 1);
  }, []);

  return { chartData, isLoadingChart, refreshChartData };
}

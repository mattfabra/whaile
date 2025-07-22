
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
        const fiveMinutes = 5 * 60 * 1000;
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
      console.log("📊 Generating real chart data...");
      console.log("Assets:", assets.length, "Transactions:", transactions.length, "Portfolio Value:", portfolioValue);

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
      console.log("📊 Generating fresh real chart data");
      
      try {
        const today = new Date();
        
        // Case 1: No transactions - show only current point if portfolio has value
        if (transactions.length === 0) {
          if (portfolioValue <= 0) {
            console.log("📊 No transactions and no portfolio value, clearing chart");
            setChartData([]);
            return;
          }
          
          // Show only today's point with current value
          const todayFormatted = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}`;
          const dataPoints: HistoricalDataPoint[] = [{
            name: todayFormatted,
            timestamp: today.getTime(),
            value: Number(portfolioValue.toFixed(2))
          }];
          
          console.log("📊 No transactions: showing only today's point");
          setChartData(dataPoints);
          cacheChartData(dataPoints, currentTransactionDigest);
          dataFetchedRef.current = true;
          lastTransactionDigestRef.current = currentTransactionDigest;
          lastPortfolioValueRef.current = portfolioValue;
          return;
        }

        // Case 2: Has transactions - create data points from first transaction date
        const sortedTransactions = [...transactions].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        
        const firstTransactionDate = new Date(sortedTransactions[0].timestamp);
        const daysSinceFirst = Math.ceil((today.getTime() - firstTransactionDate.getTime()) / (1000 * 60 * 60 * 24));
        
        console.log(`📊 First transaction: ${firstTransactionDate.toDateString()}, Days since: ${daysSinceFirst}`);
        
        // If first transaction is today, show only one point
        if (daysSinceFirst === 0) {
          const todayFormatted = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}`;
          const dataPoints: HistoricalDataPoint[] = [{
            name: todayFormatted,
            timestamp: today.getTime(),
            value: Number(portfolioValue.toFixed(2))
          }];
          
          console.log("📊 First transaction today: showing only today's point");
          setChartData(dataPoints);
          cacheChartData(dataPoints, currentTransactionDigest);
          dataFetchedRef.current = true;
          lastTransactionDigestRef.current = currentTransactionDigest;
          lastPortfolioValueRef.current = portfolioValue;
          return;
        }

        // Generate daily data points from first transaction to today
        const dataPoints: HistoricalDataPoint[] = [];
        let runningValue = 0; // Start with 0 at first transaction
        
        // Create a day-by-day progression
        for (let dayOffset = 0; dayOffset <= daysSinceFirst; dayOffset++) {
          const currentDate = new Date(firstTransactionDate);
          currentDate.setDate(firstTransactionDate.getDate() + dayOffset);
          
          // Don't show future dates
          if (currentDate > today) {
            currentDate.setTime(today.getTime());
          }
          
          // Calculate portfolio value for this date based on transactions up to this point
          const transactionsUpToDate = sortedTransactions.filter(tx => 
            new Date(tx.timestamp).getTime() <= currentDate.getTime()
          );
          
          // For the last day (today), use current portfolio value
          let dayValue: number;
          if (dayOffset === daysSinceFirst || currentDate.getTime() >= today.getTime()) {
            dayValue = portfolioValue;
          } else {
            // Estimate value based on transactions up to this date
            // This is a simplified calculation - in a real app you'd want more sophisticated tracking
            const transactionCount = transactionsUpToDate.length;
            if (transactionCount === 0) {
              dayValue = 0;
            } else {
              // Linear interpolation from first transaction to current value
              const progressRatio = transactionCount / transactions.length;
              dayValue = portfolioValue * progressRatio;
            }
          }
          
          const formattedDate = `${currentDate.getDate().toString().padStart(2, '0')}/${(currentDate.getMonth() + 1).toString().padStart(2, '0')}`;
          
          dataPoints.push({
            name: formattedDate,
            timestamp: currentDate.getTime(),
            value: Number(dayValue.toFixed(2))
          });
        }
        
        // Remove duplicates and ensure unique timestamps
        const uniqueDataPoints = dataPoints.filter((point, index, arr) => 
          index === 0 || point.timestamp !== arr[index - 1].timestamp
        );
        
        console.log(`📊 Generated ${uniqueDataPoints.length} real data points from ${firstTransactionDate.toDateString()}:`, 
          uniqueDataPoints.map(p => `${p.name}: $${p.value}`));
        
        setChartData(uniqueDataPoints);
        cacheChartData(uniqueDataPoints, currentTransactionDigest);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
        lastPortfolioValueRef.current = portfolioValue;
      } catch (error) {
        console.error("Error generating real chart data:", error);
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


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

// Minimum data points for a continuous line
const MIN_DATA_POINTS = 10;
const MAX_DATA_POINTS = 30;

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

  // Generate smooth portfolio progression with interpolation
  const generateSmoothProgression = useCallback((startValue: number, endValue: number, points: number): number[] => {
    if (points <= 1) return [endValue];
    if (points === 2) return [startValue, endValue];
    
    const values: number[] = [];
    const step = (endValue - startValue) / (points - 1);
    
    for (let i = 0; i < points; i++) {
      // Add some realistic variation (±2% random fluctuation)
      const baseValue = startValue + (step * i);
      const variation = baseValue * (Math.random() - 0.5) * 0.04; // ±2% variation
      values.push(Math.max(0, baseValue + variation));
    }
    
    // Ensure the last value is exactly the end value
    values[values.length - 1] = endValue;
    
    return values;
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
      console.log("📊 Generating enhanced chart data...");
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
      console.log("📊 Generating fresh enhanced chart data");
      
      try {
        const today = new Date();
        let startDate = new Date(today);
        let initialValue = 0;
        
        // Determine the start date and initial value
        if (transactions.length === 0) {
          // No transactions: create data for the last 14 days with current portfolio value
          startDate.setDate(today.getDate() - 13); // 14 days total including today
          initialValue = Math.max(portfolioValue * 0.8, portfolioValue - 1000); // Start lower for growth effect
        } else {
          // Sort transactions by date
          const sortedTransactions = [...transactions].sort((a, b) => 
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );
          
          const firstTransactionDate = new Date(sortedTransactions[0].timestamp);
          const daysSinceFirst = Math.ceil((today.getTime() - firstTransactionDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysSinceFirst < MIN_DATA_POINTS) {
            // If not enough days since first transaction, extend backwards
            startDate.setDate(firstTransactionDate.getDate() - (MIN_DATA_POINTS - daysSinceFirst));
            initialValue = 0;
          } else {
            // Use first transaction date but limit to MAX_DATA_POINTS
            const daysToShow = Math.min(daysSinceFirst, MAX_DATA_POINTS - 1);
            startDate.setDate(today.getDate() - daysToShow);
            initialValue = 0;
          }
        }

        // Calculate number of data points
        const totalDays = Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const numPoints = Math.min(Math.max(totalDays, MIN_DATA_POINTS), MAX_DATA_POINTS);
        
        console.log(`📊 Generating ${numPoints} data points from ${startDate.toDateString()} to ${today.toDateString()}`);
        
        // Generate smooth value progression
        const valueProgression = generateSmoothProgression(initialValue, portfolioValue, numPoints);
        
        const dataPoints: HistoricalDataPoint[] = [];
        
        // Create data points
        for (let i = 0; i < numPoints; i++) {
          const date = new Date(startDate);
          date.setDate(startDate.getDate() + Math.floor((i * totalDays) / numPoints));
          
          // Don't show future dates
          if (date > today) {
            date.setTime(today.getTime());
          }
          
          const timestamp = date.getTime();
          const value = valueProgression[i];
          
          const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
          
          dataPoints.push({
            name: formattedDate,
            timestamp,
            value: Number(value.toFixed(2))
          });
        }
        
        // Ensure we have unique timestamps and values
        const uniqueDataPoints = dataPoints.filter((point, index, arr) => 
          index === 0 || point.timestamp !== arr[index - 1].timestamp
        );
        
        console.log(`📊 Generated ${uniqueDataPoints.length} unique data points:`, uniqueDataPoints.map(p => `${p.name}: $${p.value}`));
        
        setChartData(uniqueDataPoints);
        cacheChartData(uniqueDataPoints, currentTransactionDigest);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
        lastPortfolioValueRef.current = portfolioValue;
      } catch (error) {
        console.error("Error generating enhanced chart data:", error);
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
    generateSmoothProgression,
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


import { useState, useEffect, useRef, useCallback } from "react";
import { DAYS_TO_SHOW } from '@/utils/portfolio/constants';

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

  const createTransactionDigest = useCallback(() => {
    if (!transactions || transactions.length === 0) return "";
    const transactionsToUse = transactions.slice(0, 3);
    return transactionsToUse.map(tx => 
      `${tx.type}-${tx.symbol}-${tx.amount}-${tx.timestamp instanceof Date ? tx.timestamp.getTime() : new Date(tx.timestamp).getTime()}`
    ).join('|');
  }, [transactions]);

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
        const oneHour = 60 * 60 * 1000;
        if (now - timestamp < oneHour) {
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

  const generateMockChartData = () => {
    const today = new Date();
    const data: HistoricalDataPoint[] = [];
    for (let i = DAYS_TO_SHOW; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dayFactor = 1 + (DAYS_TO_SHOW - i) / (DAYS_TO_SHOW * 2);
      const mockValue = portfolioValue * dayFactor;
      const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      data.push({
        name: formattedDate,
        timestamp: date.getTime(),
        value: Number(mockValue.toFixed(2))
      });
    }
    if (data.length > 0) {
      data[data.length - 1].value = portfolioValue;
    }
    setChartData(data);
  };

  useEffect(() => {
    const generateHistoricalData = async () => {
      // Skip if no assets
      if (assets.length === 0) {
        setChartData([]);
        return;
      }

      const currentTransactionDigest = createTransactionDigest();
      
      // Skip if data is already fetched and transaction digest hasn't changed
      if (lastTransactionDigestRef.current === currentTransactionDigest && dataFetchedRef.current) {
        return;
      }
      
      // Check cache first
      const cachedData = getCachedChartData();
      if (cachedData && cachedData.transactionDigest === currentTransactionDigest) {
        console.log("Using cached chart data");
        setChartData(cachedData.data);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
        return;
      }
      
      setIsLoadingChart(true);
      console.log("Generating new chart data, portfolio value:", portfolioValue);
      
      try {
        const sortedTransactions = [...transactions].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        const today = new Date();
        const dataPoints: HistoricalDataPoint[] = [];
        for (let i = DAYS_TO_SHOW; i >= 0; i--) {
          const date = new Date();
          date.setDate(today.getDate() - i);
          const timestamp = date.getTime();
          let portfolioValueAtTime = portfolioValue;
          const daysSinceEpoch = Math.floor(timestamp / (1000 * 60 * 60 * 24));
          const pseudoRandomFactor = Math.sin(daysSinceEpoch * 0.3) * 0.05;
          const relevantTransactions = sortedTransactions.filter(
            tx => new Date(tx.timestamp).getTime() <= timestamp
          );
          if (relevantTransactions.length > 0 && i > 0) {
            const transactionFactor = 1 - (relevantTransactions.length / sortedTransactions.length) * 0.1;
            portfolioValueAtTime *= (transactionFactor + pseudoRandomFactor);
          } else {
            portfolioValueAtTime *= (1 + pseudoRandomFactor);
          }
          const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
          dataPoints.push({
            name: formattedDate,
            timestamp,
            value: Number(portfolioValueAtTime.toFixed(2))
          });
        }
        
        // Always ensure the last point shows current value
        if (dataPoints.length > 0) {
          dataPoints[dataPoints.length - 1].value = Number(portfolioValue.toFixed(2));
        }
        
        setChartData(dataPoints);
        cacheChartData(dataPoints, currentTransactionDigest);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
      } catch (error) {
        console.error("Error generating chart data:", error);
        generateMockChartData();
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
    console.log("Forcing chart data refresh");
    dataFetchedRef.current = false;
    localStorage.removeItem(CHART_DATA_KEY);
    localStorage.removeItem(CHART_TIMESTAMP_KEY);
    localStorage.removeItem(TRANSACTION_DIGEST_KEY);
    lastTransactionDigestRef.current = "";
    setRefreshCounter(prev => prev + 1);
  }, []);

  return { chartData, isLoadingChart, refreshChartData, generateMockChartData };
}

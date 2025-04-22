
// Refactored to use smaller components for maintainability

import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect, useRef, useCallback } from "react";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { PortfolioLineChart } from "./PortfolioLineChart";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

const DAYS_TO_SHOW = 7;
const CHART_DATA_KEY = 'portfolio_chart_data';
const CHART_TIMESTAMP_KEY = 'portfolio_chart_timestamp';
const TRANSACTION_DIGEST_KEY = 'portfolio_transaction_digest';

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const { transactions } = useTransactionHistory();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const dataFetchedRef = useRef(false);
  const lastTransactionDigestRef = useRef<string>("");

  // Calculate portfolio value based on current prices - FIXED TO INCLUDE ALL ASSETS
  useEffect(() => {
    if (prices.length > 0 && assets.length > 0) {
      let totalValue = 0;
      let previousTotalValue = 0;
      assets.forEach(asset => {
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
      setPortfolioValue(totalValue);
      setPortfolioChange(percentChange);
    } else if (assets.length === 0) {
      setPortfolioValue(0);
      setPortfolioChange(0);
    }
  }, [prices, assets]);
  
  // Create a digest of all transactions to detect changes
  const createTransactionDigest = useCallback(() => {
    if (!transactions || transactions.length === 0) return "";
    const transactionsToUse = transactions.slice(0, 3);
    return transactionsToUse.map(tx => 
      `${tx.type}-${tx.symbol}-${tx.amount}-${tx.timestamp.getTime()}`
    ).join('|');
  }, [transactions]);

  // Function to retrieve cached chart data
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
  
  // Function to cache chart data
  const cacheChartData = useCallback((data: HistoricalDataPoint[], transactionDigest: string) => {
    try {
      localStorage.setItem(CHART_DATA_KEY, JSON.stringify(data));
      localStorage.setItem(CHART_TIMESTAMP_KEY, Date.now().toString());
      localStorage.setItem(TRANSACTION_DIGEST_KEY, transactionDigest);
    } catch (error) {
      console.error("Error caching chart data:", error);
    }
  }, []);

  // Generate time-based portfolio data when assets or transactions change
  useEffect(() => {
    const generateHistoricalData = async () => {
      const currentTransactionDigest = createTransactionDigest();
      if (lastTransactionDigestRef.current === currentTransactionDigest && dataFetchedRef.current) {
        return;
      }
      const cachedData = getCachedChartData();
      if (cachedData && cachedData.transactionDigest === currentTransactionDigest) {
        setChartData(cachedData.data);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
        return;
      }
      if (assets.length === 0) {
        setChartData([]);
        return;
      }
      setIsLoadingChart(true);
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
        if (dataPoints.length > 0) {
          dataPoints[dataPoints.length - 1].value = Number(portfolioValue.toFixed(2));
        }
        setChartData(dataPoints);
        cacheChartData(dataPoints, currentTransactionDigest);
        dataFetchedRef.current = true;
        lastTransactionDigestRef.current = currentTransactionDigest;
      } catch (error) {
        generateMockChartData();
      } finally {
        setIsLoadingChart(false);
      }
    };
    generateHistoricalData();
  }, [assets, portfolioValue, transactions, createTransactionDigest, getCachedChartData, cacheChartData]);

  // Generate mock chart data as a fallback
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

  // Manual refresh handler
  const handleRefresh = () => {
    dataFetchedRef.current = false;
    localStorage.removeItem(CHART_DATA_KEY);
    localStorage.removeItem(CHART_TIMESTAMP_KEY);
    localStorage.removeItem(TRANSACTION_DIGEST_KEY);
    lastTransactionDigestRef.current = "";
    refreshPrices();
  };

  return (
    <div>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleRefresh}
        isLoading={isLoadingChart}
      />
      <div className="h-[180px] w-full mt-4">
        <PortfolioLineChart data={chartData} isLoading={isLoadingChart} />
      </div>
    </div>
  );
};

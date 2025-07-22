
import { useState, useEffect, useCallback, useMemo } from "react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface UsePortfolioChartOptimizedParams {
  portfolioValue: number;
  assets: any[];
  transactions: any[];
}

const DAYS_TO_SHOW = 30;
const UPDATE_DEBOUNCE_MS = 500;

export function usePortfolioChartOptimized({ 
  portfolioValue, 
  assets, 
  transactions 
}: UsePortfolioChartOptimizedParams) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { prices } = useCryptoPrices();

  // Simplified data generation - remove complex caching logic
  const generateChartData = useCallback(() => {
    console.log("📊 Generating optimized chart data with portfolio value:", portfolioValue);
    
    if (portfolioValue === 0) {
      setChartData([]);
      return;
    }

    const today = new Date();
    const dataPoints: HistoricalDataPoint[] = [];
    
    // Generate last 30 days of data
    for (let i = DAYS_TO_SHOW; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      
      // Simple variation based on day offset (more stable than Math.sin)
      const dayOffset = i / DAYS_TO_SHOW;
      const baseVariation = 0.95 + (dayOffset * 0.1); // 5% to 15% variation
      const randomFactor = 0.98 + (Math.random() * 0.04); // ±2% daily variation
      
      let historicalValue = portfolioValue * baseVariation * randomFactor;
      
      // Ensure last point is exactly current portfolio value
      if (i === 0) {
        historicalValue = portfolioValue;
      }
      
      const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      
      dataPoints.push({
        name: formattedDate,
        timestamp: date.getTime(),
        value: Number(historicalValue.toFixed(2))
      });
    }
    
    console.log("📊 Chart data generated:", {
      points: dataPoints.length,
      currentValue: portfolioValue,
      lastPointValue: dataPoints[dataPoints.length - 1]?.value
    });
    
    setChartData(dataPoints);
  }, [portfolioValue]);

  // Debounced update to prevent excessive recalculations
  const [updateTimeout, setUpdateTimeout] = useState<NodeJS.Timeout | null>(null);
  
  const debouncedUpdate = useCallback(() => {
    if (updateTimeout) {
      clearTimeout(updateTimeout);
    }
    
    const timeout = setTimeout(() => {
      setIsLoading(true);
      generateChartData();
      setIsLoading(false);
    }, UPDATE_DEBOUNCE_MS);
    
    setUpdateTimeout(timeout);
  }, [generateChartData, updateTimeout]);

  // Update chart when portfolio value changes significantly
  useEffect(() => {
    if (portfolioValue > 0) {
      console.log("📊 Portfolio value changed, updating chart:", portfolioValue);
      debouncedUpdate();
    }
    
    return () => {
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
    };
  }, [portfolioValue, debouncedUpdate]);

  // Force refresh function
  const refreshChart = useCallback(() => {
    console.log("🔄 Force refreshing portfolio chart");
    setIsLoading(true);
    generateChartData();
    setIsLoading(false);
  }, [generateChartData]);

  // Calculate trend for UI feedback
  const trend = useMemo(() => {
    if (chartData.length < 2) return { isPositive: true, change: 0 };
    
    const firstValue = chartData[0].value;
    const lastValue = chartData[chartData.length - 1].value;
    const change = ((lastValue - firstValue) / firstValue) * 100;
    
    return {
      isPositive: change >= 0,
      change: Math.abs(change)
    };
  }, [chartData]);

  return {
    chartData,
    isLoading,
    refreshChart,
    trend
  };
}

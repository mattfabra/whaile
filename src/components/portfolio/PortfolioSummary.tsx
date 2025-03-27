
import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
} from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { fetchPriceHistory, SYMBOL_TO_ID } from "@/services/crypto/coingeckoApi";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { prices, lastUpdate, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [lastSignificantChange, setLastSignificantChange] = useState<Date | null>(null);

  // Calculate portfolio value based on current prices
  useEffect(() => {
    if (prices.length > 0) {
      let currentValue = 0;
      let previousTotalValue = 0;

      assets.forEach(asset => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        
        if (priceData) {
          currentValue += asset.amount * priceData.price;
          
          // Calculate previous value based on 24h change
          const previousPrice = priceData.price / (1 + (priceData.change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
        } else {
          // Fallback to using stored value if no price data found
          currentValue += asset.value;
          previousTotalValue += asset.value;
        }
      });

      // Check if there's a significant change (>2%)
      if (previousTotalValue > 0) {
        const change = ((currentValue - previousTotalValue) / previousTotalValue) * 100;
        
        if (Math.abs(change - portfolioChange) > 2) {
          setLastSignificantChange(new Date());
        }
        
        setPortfolioChange(change);
      }
      
      setPortfolioValue(currentValue);
    }
  }, [prices, assets]);

  // Fetch historical data for main assets in the portfolio
  useEffect(() => {
    const fetchHistoricalData = async () => {
      if (assets.length === 0) return;
      
      setIsLoadingChart(true);
      
      try {
        // Get the dominant asset in the portfolio
        const dominantAsset = assets.reduce((prev, current) => {
          const prevValue = prices.find(p => p.symbol === prev.symbol)?.price * prev.amount || prev.value;
          const currentValue = prices.find(p => p.symbol === current.symbol)?.price * current.amount || current.value;
          return prevValue > currentValue ? prev : current;
        });
        
        if (!dominantAsset || !SYMBOL_TO_ID[dominantAsset.symbol]) {
          // Fallback to generating mock data
          generateMockChartData();
          return;
        }
        
        const data = await fetchPriceHistory(dominantAsset.symbol, 30);
        
        if (data.prices.length > 0) {
          const chartPoints: HistoricalDataPoint[] = data.prices.map(([timestamp, price]) => {
            const date = new Date(timestamp);
            return {
              name: date.toLocaleDateString(),
              timestamp,
              value: price
            };
          });
          
          // Take a subset of points to make the chart cleaner
          const step = Math.max(1, Math.floor(chartPoints.length / 15));
          const filteredPoints = chartPoints.filter((_, i) => i % step === 0);
          
          setChartData(filteredPoints);
        } else {
          generateMockChartData();
        }
      } catch (error) {
        console.error("Error fetching historical data:", error);
        generateMockChartData();
      } finally {
        setIsLoadingChart(false);
      }
    };
    
    fetchHistoricalData();
  }, [assets, prices]);

  // Generate mock chart data as a fallback
  const generateMockChartData = () => {
    const today = new Date();
    const data: HistoricalDataPoint[] = [];
    
    // Generate 30 days of data
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      
      // Base the mock data on the current portfolio value
      const randomFactor = 0.8 + (Math.random() * 0.4); // between 0.8 and 1.2
      const mockValue = (portfolioValue / 2) * randomFactor * (1 + (30 - i) / 100);
      
      data.push({
        name: date.toLocaleDateString(),
        timestamp: date.getTime(),
        value: mockValue
      });
    }
    
    setChartData(data);
  };

  // Manual refresh handler
  const handleRefresh = () => {
    refreshPrices();
  };

  // Custom tooltip with white text for better readability
  const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-black/80 rounded border border-gray-700 text-white">
          <p className="text-sm">{`${label}: $${payload[0].value?.toLocaleString()}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-lg font-semibold">Portfolio Value</h2>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleRefresh}
          className="h-8 px-2"
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          <span className="text-xs">Refresh</span>
        </Button>
      </div>
      
      <p className="text-2xl font-bold text-primary">${portfolioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</p>
      <div className="flex items-center gap-2">
        <p className={`text-xs ${portfolioChange >= 0 ? 'text-success' : 'text-destructive'}`}>
          {portfolioChange > 0 ? '+' : ''}{portfolioChange.toFixed(2)}% (24h)
        </p>
        {lastSignificantChange && (
          <p className="text-xs text-muted-foreground">
            Last significant change: {lastSignificantChange.toLocaleTimeString()}
          </p>
        )}
      </div>

      <div className="h-[180px] w-full mt-4">
        {isLoadingChart ? (
          <div className="h-full w-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
              <XAxis 
                dataKey="name" 
                stroke="#888888"
                tick={{ fontSize: 10 }}
              />
              <YAxis 
                stroke="#888888"
                tick={{ fontSize: 10 }}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#38BDF8"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-2 text-xs text-right text-muted-foreground">
        Last updated: {lastUpdate?.toLocaleTimeString() || 'Not available'}
      </div>
    </div>
  );
};

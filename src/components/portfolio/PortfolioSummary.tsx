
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
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

export const PortfolioSummary = () => {
  const { assets, transactions } = useWallet();
  const { prices, lastUpdate, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [lastSignificantChange, setLastSignificantChange] = useState<Date | null>(null);

  // Calculate portfolio value based on current prices using our shared calculation function
  useEffect(() => {
    if (prices.length > 0) {
      const { currentValue, percentChange, previousValue } = calculatePortfolioValue(assets, prices);
      
      // Check if there's a significant change (>2%)
      if (previousValue > 0 && Math.abs(portfolioValue - currentValue) / portfolioValue > 0.02) {
        setLastSignificantChange(new Date());
      }
      
      setPortfolioValue(currentValue);
      setPortfolioChange(percentChange);
    }
  }, [prices, assets, portfolioValue]);

  // Generate time-based portfolio data using transaction history
  useEffect(() => {
    const generateHistoricalData = async () => {
      if (assets.length === 0) {
        setChartData([]);
        return;
      }
      
      setIsLoadingChart(true);
      
      try {
        // Sort transactions by date
        const sortedTransactions = [...transactions].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        
        // If we have transactions, create historical data points
        if (sortedTransactions.length > 0) {
          // Get price history for main assets to estimate historical values
          const assetValues = await Promise.all(
            assets.map(async (asset) => {
              if (SYMBOL_TO_ID[asset.symbol]) {
                try {
                  const data = await fetchPriceHistory(asset.symbol, 30);
                  return { 
                    symbol: asset.symbol, 
                    data: data.prices 
                  };
                } catch (e) {
                  console.error(`Failed to fetch history for ${asset.symbol}:`, e);
                  return { symbol: asset.symbol, data: [] };
                }
              }
              return { symbol: asset.symbol, data: [] };
            })
          );
          
          // Create data points for the last 30 days
          const today = new Date();
          const dataPoints: HistoricalDataPoint[] = [];
          
          for (let i = 30; i >= 0; i--) {
            const date = new Date();
            date.setDate(today.getDate() - i);
            const timestamp = date.getTime();
            
            // Calculate portfolio value at this point in time
            let portfolioValueAtTime = 0;
            
            // For each asset, find its closest historical price
            assets.forEach(asset => {
              const assetHistory = assetValues.find(av => av.symbol === asset.symbol);
              if (assetHistory && assetHistory.data.length > 0) {
                // Find closest price data point to the current timestamp
                const closestPricePoint = assetHistory.data.reduce((prev, curr) => {
                  return Math.abs(curr[0] - timestamp) < Math.abs(prev[0] - timestamp) ? curr : prev;
                });
                
                // Calculate asset value at this point
                const priceAtTime = closestPricePoint[1];
                
                // Calculate how much of this asset was owned at this time based on transactions
                const relevantTransactions = sortedTransactions.filter(tx => 
                  tx.symbol === asset.symbol && new Date(tx.timestamp).getTime() <= timestamp
                );
                
                let amountAtTime = 0;
                relevantTransactions.forEach(tx => {
                  if (tx.type === 'buy') {
                    amountAtTime += tx.amount;
                  } else if (tx.type === 'sell') {
                    amountAtTime -= tx.amount;
                  }
                });
                
                // Add this asset's value to the total
                portfolioValueAtTime += amountAtTime * priceAtTime;
              } else {
                // Fallback to current value if no historical data
                const currentPrice = prices.find(p => p.symbol === asset.symbol)?.price || 0;
                portfolioValueAtTime += asset.amount * currentPrice;
              }
            });
            
            dataPoints.push({
              name: date.toLocaleDateString(),
              timestamp,
              value: portfolioValueAtTime
            });
          }
          
          // If we have at least some data points, use them
          if (dataPoints.some(dp => dp.value > 0)) {
            setChartData(dataPoints);
          } else {
            // Fallback to generating mock data based on current portfolio value
            generateMockChartData();
          }
        } else {
          // No transactions, generate mock data
          generateMockChartData();
        }
      } catch (error) {
        console.error("Error generating historical portfolio data:", error);
        generateMockChartData();
      } finally {
        setIsLoadingChart(false);
      }
    };
    
    generateHistoricalData();
  }, [assets, prices, transactions]);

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

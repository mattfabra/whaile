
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

// Mock historical data - in a real app, this would come from an API
const generateMockHistoricalData = (currentValue: number) => {
  const today = new Date();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const data = [];
  
  // Generate 6 months of data working backwards from current value
  let previousValue = currentValue;
  
  for (let i = 5; i >= 0; i--) {
    const date = new Date(today);
    date.setMonth(today.getMonth() - i);
    
    // Random fluctuation between -15% and +20%
    const change = (Math.random() * 0.35) - 0.15;
    
    // If it's the last item, use the current value
    const value = i === 0 ? currentValue : previousValue / (1 + change);
    previousValue = value;
    
    data.push({
      name: months[date.getMonth()],
      value: Math.round(value)
    });
  }
  
  return data;
};

export const PortfolioSummary = () => {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [chartData, setChartData] = useState<{name: string, value: number}[]>([]);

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

      setPortfolioValue(currentValue);
      
      // Calculate percentage change
      if (previousTotalValue > 0) {
        const change = ((currentValue - previousTotalValue) / previousTotalValue) * 100;
        setPortfolioChange(change);
      }
      
      // Generate chart data based on current portfolio value
      setChartData(generateMockHistoricalData(currentValue));
    }
  }, [prices, assets]);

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
      <div className="mb-2">
        <h2 className="text-lg font-semibold">Portfolio Value</h2>
        <p className="text-2xl font-bold text-primary">${portfolioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</p>
        <p className={`text-xs ${portfolioChange >= 0 ? 'text-success' : 'text-destructive'}`}>
          {portfolioChange > 0 ? '+' : ''}{portfolioChange.toFixed(2)}% (24h)
        </p>
      </div>

      <div className="h-[180px] w-full">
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
      </div>
    </div>
  );
};


import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";
import { useChartDataWithCache } from "@/hooks/useChartDataWithCache";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export const PortfolioSummary = () => {
  const { assets, transactions } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [forceRefresh, setForceRefresh] = useState(false);
  const [lastSignificantChange, setLastSignificantChange] = useState<Date | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);

  // Use our custom hook for chart data
  const { 
    chartData, 
    isLoading: isLoadingChart, 
    lastUpdated: chartLastUpdated, 
    refreshData: refreshChartData 
  } = useChartDataWithCache(assets, prices, transactions, forceRefresh);

  // Calculate portfolio value based on current prices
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
  
  // Show update message when chart data is refreshed
  useEffect(() => {
    if (chartLastUpdated) {
      setUpdateMessage("Dados atualizados agora");
      
      // Clear the message after 3 seconds
      const timer = setTimeout(() => {
        setUpdateMessage(null);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [chartLastUpdated]);

  // Manual refresh handler
  const handleRefresh = () => {
    setForceRefresh(true);
    refreshPrices();
    refreshChartData();
    
    // Reset force refresh flag after a delay
    setTimeout(() => {
      setForceRefresh(false);
    }, 500);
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

      <div className="h-[170px] w-full mt-4 relative">
        {isLoadingChart ? (
          <div className="h-full w-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <ChartContainer
            config={{
              portfolio: {
                label: "Portfolio Value",
                color: "#38BDF8"
              }
            }}
          >
            <LineChart 
              data={chartData} 
              margin={{ top: 5, right: 10, bottom: 20, left: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.05} vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="#888888"
                tick={{ fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: '#888888', opacity: 0.3 }}
                dy={10}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value: any) => [
                      `$${Number(value).toLocaleString()}`
                    ]}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="value"
                name="portfolio"
                stroke="var(--color-portfolio, #38BDF8)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: "#38BDF8", strokeWidth: 2, fill: "#38BDF8" }}
                // Make the line curve more rounded
                connectNulls={true}
                // Add smooth curve
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </LineChart>
          </ChartContainer>
        )}
        
        {updateMessage && (
          <div className="absolute top-0 right-0 bg-background/80 text-xs text-success py-1 px-2 rounded">
            {updateMessage}
          </div>
        )}
      </div>
    </div>
  );
};

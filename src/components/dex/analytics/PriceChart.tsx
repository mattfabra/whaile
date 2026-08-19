import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { analyticsService, PricePoint } from '@/services/dex/analyticsService';
import { formatCurrency } from '@/utils/cryptoFormatters';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface PriceChartProps {
  tokenSymbol: string;
}

export const PriceChart: React.FC<PriceChartProps> = ({ tokenSymbol }) => {
  const [priceData, setPriceData] = useState<PricePoint[]>([]);
  const [period, setPeriod] = useState<'1h' | '24h' | '7d' | '30d'>('24h');
  const [loading, setLoading] = useState(true);
  const [priceChange, setPriceChange] = useState<number>(0);

  useEffect(() => {
    loadPriceData();
  }, [tokenSymbol, period]);

  const loadPriceData = async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getPriceHistory(tokenSymbol, period);
      setPriceData(data);

      // Calculate price change
      if (data.length > 0) {
        const first = data[0].close;
        const last = data[data.length - 1].close;
        const change = ((last - first) / first) * 100;
        setPriceChange(change);
      }
    } catch (error) {
      console.error('Error loading price data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    if (period === '1h') {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (period === '24h') {
      return date.toLocaleTimeString('en-US', { hour: '2-digit' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const currentPrice = priceData.length > 0 ? priceData[priceData.length - 1].close : 0;
  const isPositive = priceChange >= 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl">{tokenSymbol} Price</CardTitle>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-3xl font-bold">
                ${formatCurrency(currentPrice, 2)}
              </span>
              <div className={`flex items-center gap-1 ${isPositive ? 'text-success' : 'text-destructive'}`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <span className="font-medium">
                  {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-1">
            {(['1h', '24h', '7d', '30d'] as const).map((p) => (
              <Button
                key={p}
                variant={period === p ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPeriod(p)}
              >
                {p}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {loading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="text-muted-foreground">Loading chart...</div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={priceData}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis 
                dataKey="timestamp" 
                tickFormatter={formatTimestamp}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                tickFormatter={(value) => `$${formatCurrency(value, 0)}`}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (!active || !payload || !payload[0]) return null;
                  const data = payload[0].payload as PricePoint;
                  return (
                    <div className="bg-background border border-border p-3 rounded-lg shadow-lg">
                      <p className="text-sm text-muted-foreground mb-1">
                        {new Date(data.timestamp).toLocaleString()}
                      </p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Open:</span>
                          <span className="font-medium">${formatCurrency(data.open, 2)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">High:</span>
                          <span className="font-medium text-success">${formatCurrency(data.high, 2)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Low:</span>
                          <span className="font-medium text-destructive">${formatCurrency(data.low, 2)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Close:</span>
                          <span className="font-medium">${formatCurrency(data.close, 2)}</span>
                        </div>
                        <div className="flex justify-between gap-4 pt-1 border-t border-border">
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="font-medium">${formatCurrency(data.volume, 0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Area 
                type="monotone" 
                dataKey="close" 
                stroke={isPositive ? "#10b981" : "#ef4444"}
                strokeWidth={2}
                fill="url(#colorPrice)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

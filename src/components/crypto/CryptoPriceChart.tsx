import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { useCryptoPriceChart, ChartDataPoint } from '@/hooks/useCryptoPriceChart';
import { formatDecimal } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';

type TimeRange = '1h' | '24h' | '7d' | '30d' | '90d';

interface CryptoPriceChartProps {
  symbol: string;
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: ChartDataPoint;
  }>;
  label?: string;
}

const CustomTooltip: React.FC<TooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length > 0) {
    const data = payload[0].payload;
    const price = payload[0].value;
    
    return (
      <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
        <div className="space-y-1">
          <p className="text-sm font-medium">
            ${formatDecimal(price, 2)}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.date} - {data.time}
          </p>
        </div>
      </div>
    );
  }
  return null;
};

export const CryptoPriceChart: React.FC<CryptoPriceChartProps> = ({
  symbol,
  timeRange,
  onTimeRangeChange,
}) => {
  const { locale, t } = useLanguage();
  const dateLocale = intlLocale(locale);
  const { chartData, isLoading, error, lastUpdate, refreshData, hasData } = useCryptoPriceChart(symbol, timeRange);

  // Calculate if trend is positive or negative
  const trendData = useMemo(() => {
    if (!hasData || chartData.length < 2) return null;
    
    const firstPrice = chartData[0].price;
    const lastPrice = chartData[chartData.length - 1].price;
    const isPositive = lastPrice >= firstPrice;
    const changePercent = ((lastPrice - firstPrice) / firstPrice) * 100;
    
    return { isPositive, changePercent };
  }, [chartData, hasData]);

  // Format X-axis labels based on time range
  const formatXAxisLabel = (timestamp: number) => {
    const date = new Date(timestamp);
    
    switch (timeRange) {
      case '1h':
      case '24h':
        return date.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });
      case '7d':
        return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
      case '30d':
      case '90d':
        return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
      default:
        return '';
    }
  };

  // Time range buttons
  const timeRanges: { value: TimeRange; label: string }[] = [
    { value: '1h', label: '1H' },
    { value: '24h', label: '24H' },
    { value: '7d', label: '7D' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
  ];

  if (isLoading && !hasData) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-32" />
              <div className="flex space-x-1">
                {timeRanges.map((range) => (
                  <Skeleton key={range.value} className="h-8 w-12" />
                ))}
              </div>
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Header with controls */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">{t("cryptoChart.title")}</h3>
              {lastUpdate && (
                <p className="text-xs text-muted-foreground">
                  {t("cryptoChart.lastUpdate")} {lastUpdate.toLocaleTimeString(dateLocale)}
                </p>
              )}
              {trendData && (
                <p className={`text-xs font-medium ${
                  trendData.isPositive ? 'text-success' : 'text-destructive'
                }`}>
                  {trendData.isPositive ? '+' : ''}{formatDecimal(trendData.changePercent, 2)}% ({timeRange})
                </p>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshData}
                disabled={isLoading}
                className="h-8 w-8 p-0"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              
              <div className="flex space-x-1">
                {timeRanges.map((range) => (
                  <Button
                    key={range.value}
                    variant={timeRange === range.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onTimeRangeChange(range.value)}
                    disabled={isLoading}
                  >
                    {range.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Error state */}
          {error && (
            <div className="flex items-center justify-center h-64 bg-muted/50 rounded-lg">
              <div className="text-center space-y-2">
                <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
                <p className="text-sm text-muted-foreground">{error}</p>
                <Button variant="outline" size="sm" onClick={refreshData}>
                  {t("news.retry")}
                </Button>
              </div>
            </div>
          )}

          {/* Chart */}
          {hasData && !error && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid 
                    strokeDasharray="3 3" 
                    className="stroke-muted-foreground/20"
                  />
                  <XAxis
                    dataKey="timestamp"
                    tick={{ fontSize: 11 }}
                    tickFormatter={formatXAxisLabel}
                    className="text-muted-foreground"
                  />
                  <YAxis
                    domain={['dataMin', 'dataMax']}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => `$${formatDecimal(value, 2)}`}
                    className="text-muted-foreground"
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#2563eb"
                    strokeWidth={3}
                    connectNulls={true}
                    dot={false}
                    activeDot={{ 
                      r: 5, 
                      fill: "#2563eb",
                      stroke: 'hsl(var(--background))',
                      strokeWidth: 2
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Empty state */}
          {!hasData && !isLoading && !error && (
            <div className="flex items-center justify-center h-64 bg-muted/50 rounded-lg">
              <p className="text-muted-foreground">{t("cryptoChart.emptyPeriod")}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

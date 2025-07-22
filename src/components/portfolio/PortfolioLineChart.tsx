
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { PortfolioChartTooltipModern } from "./PortfolioChartTooltipModern";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioLineChartProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
}

export const PortfolioLineChart = ({ data, isLoading }: PortfolioLineChartProps) => {
  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Sem dados disponíveis</p>
      </div>
    );
  }

  // Calculate if portfolio is trending up or down for color
  const isPositiveTrend = data.length > 1 ? 
    data[data.length - 1].value >= data[0].value : true;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart 
        data={data} 
        margin={{ top: 10, right: 5, bottom: 20, left: 0 }}
      >
        <defs>
          <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
            <stop 
              offset="5%" 
              stopColor={isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
              stopOpacity={0.3}
            />
            <stop 
              offset="95%" 
              stopColor={isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
              stopOpacity={0.05}
            />
          </linearGradient>
          <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
            <stop 
              offset="0%" 
              stopColor={isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
              stopOpacity={0.8}
            />
            <stop 
              offset="100%" 
              stopColor={isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))"} 
              stopOpacity={1}
            />
          </linearGradient>
        </defs>
        
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke="hsl(var(--border))"
          opacity={0.2}
          vertical={false}
        />
        
        <XAxis 
          dataKey="name" 
          axisLine={false}
          tickLine={false}
          tick={{ 
            fontSize: 10, 
            fill: "hsl(var(--muted-foreground))",
            dy: 5
          }}
          tickMargin={8}
        />
        
        <YAxis 
          axisLine={false}
          tickLine={false}
          tick={{ 
            fontSize: 10, 
            fill: "hsl(var(--muted-foreground))"
          }}
          width={50}
          tickFormatter={(value) => `$${value.toLocaleString('en-US', {notation: 'compact'})}`}
        />
        
        <Tooltip 
          content={<PortfolioChartTooltipModern data={data} />}
          cursor={{
            stroke: "hsl(var(--border))",
            strokeWidth: 1,
            strokeDasharray: "3 3"
          }}
        />
        
        <Area
          type="monotone"
          dataKey="value"
          stroke="url(#lineGradient)"
          strokeWidth={3}
          fill="url(#portfolioGradient)"
          connectNulls={true}
          dot={false}
          activeDot={{ 
            r: 6, 
            strokeWidth: 3,
            stroke: "hsl(var(--background))",
            fill: isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))",
            className: "drop-shadow-lg"
          }}
          animationDuration={1000}
          animationBegin={200}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

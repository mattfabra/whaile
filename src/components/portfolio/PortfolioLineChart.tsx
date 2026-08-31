
import {
  AreaChart,
  Area,
  XAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { PortfolioChartTooltipModern } from "./PortfolioChartTooltipModern";
import { usePortfolioTheme } from "./hooks/usePortfolioTheme";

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
  const { hslColor, themeColor } = usePortfolioTheme();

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
        <p className="text-muted-foreground text-sm">Faça seu primeiro aporte para ver o gráfico</p>
      </div>
    );
  }

  // Single-point state: show a highlighted dot with a clear label so the user
  // understands tracking has started and the line will form from tomorrow.
  if (data.length === 1) {
    const point = data[0];
    return (
      <div className="h-full w-full flex flex-col items-center justify-center gap-2">
        <div
          className="h-3 w-3 rounded-full shadow-md"
          style={{ backgroundColor: `hsl(${hslColor})` }}
        />
        <p className="text-xs text-muted-foreground">
          {point.name} · Começou a acompanhar hoje
        </p>
      </div>
    );
  }

  // Calculate if portfolio is trending up or down for color
  const isPositiveTrend = data.length > 1 ? 
    data[data.length - 1].value >= data[0].value : true;

  // Debug log to see what data we're receiving
  console.log("📊 PortfolioLineChart rendering with", data.length, "data points:", data.map(d => `${d.name}: $${d.value}`));
  
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
        margin={{ top: 10, right: 5, bottom: 20, left: 0 }}
      >
        <defs>
          <linearGradient id="portfolioAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`hsl(${hslColor})`} stopOpacity={0.25} />
            <stop offset="100%" stopColor={`hsl(${hslColor})`} stopOpacity={0} />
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
          interval="preserveStartEnd"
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
          type="monotoneX"
          dataKey="value"
          stroke={`hsl(${hslColor})`}
          strokeWidth={2}
          fill="url(#portfolioAreaGradient)"
          connectNulls={true}
          dot={data.length <= 5 ? {
            r: 3,
            strokeWidth: 2,
            stroke: `hsl(${hslColor})`,
            fill: `hsl(${hslColor})`
          } : false}
          activeDot={{
            r: 5,
            strokeWidth: 2,
            stroke: "hsl(var(--background))",
            fill: `hsl(${hslColor})`,
            className: "drop-shadow-lg"
          }}
          animationDuration={1100}
          animationBegin={100}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

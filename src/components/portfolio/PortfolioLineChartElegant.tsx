
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { PortfolioChartTooltipReal } from "./PortfolioChartTooltipReal";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioLineChartElegantProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
  hasTransactions: boolean;
}

export const PortfolioLineChartElegant = ({ 
  data, 
  isLoading, 
  hasTransactions 
}: PortfolioLineChartElegantProps) => {
  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Carregando dados reais...</p>
        </div>
      </div>
    );
  }

  if (!hasTransactions) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground text-sm mb-2">Nenhuma transação encontrada</p>
          <p className="text-xs text-muted-foreground">Faça sua primeira transação para ver o histórico</p>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Gerando dados históricos...</p>
      </div>
    );
  }

  // Calculate if portfolio is trending up or down for color
  const isPositiveTrend = data.length > 1 ? 
    data[data.length - 1].value >= data[0].value : true;

  // Elegant gradient colors for the line
  const lineColor = isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))";

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart 
        data={data} 
        margin={{ top: 10, right: 5, bottom: 20, left: 0 }}
      >
        <defs>
          <linearGradient id="lineGradientElegant" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={lineColor} stopOpacity={0.8} />
            <stop offset="50%" stopColor={lineColor} stopOpacity={1} />
            <stop offset="100%" stopColor={lineColor} stopOpacity={0.8} />
          </linearGradient>
        </defs>
        
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke="hsl(var(--border))"
          opacity={0.15}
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
          width={60}
          tickFormatter={(value) => `R$${value.toLocaleString('pt-BR', {notation: 'compact'})}`}
        />
        
        <Tooltip 
          content={<PortfolioChartTooltipReal data={data} />}
          cursor={{
            stroke: "hsl(var(--border))",
            strokeWidth: 1,
            strokeDasharray: "3 3"
          }}
        />
        
        <Line
          type="monotone"
          dataKey="value"
          stroke="url(#lineGradientElegant)"
          strokeWidth={3}
          connectNulls={true}
          dot={false}
          activeDot={{ 
            r: 5, 
            strokeWidth: 2,
            stroke: "hsl(var(--background))",
            fill: lineColor,
            className: "drop-shadow-lg",
            style: {
              filter: "drop-shadow(0 0 6px rgba(0,0,0,0.1))"
            }
          }}
          animationDuration={1000}
          animationBegin={100}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

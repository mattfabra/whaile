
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
  // Debug log MUITO EVIDENTE para confirmar que este componente está sendo usado
  console.log("🚀🚀🚀 PORTFOLIO LINE CHART ELEGANTE ATIVO! 🚀🚀🚀", {
    componentName: "PortfolioLineChartElegant",
    timestamp: new Date().toISOString(),
    dataPoints: data.length,
    isLoading,
    hasTransactions,
    chartType: "LINE CHART (NÃO AREA!)"
  });

  // Force re-render com timestamp
  const renderKey = `elegant-line-chart-${Date.now()}`;

  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-secondary/5">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Carregando dados reais...</p>
          <p className="text-xs text-primary font-bold mt-1">📈 LINE CHART ELEGANTE</p>
        </div>
      </div>
    );
  }

  if (!hasTransactions) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-muted/20 to-muted/10">
        <div className="text-center">
          <p className="text-muted-foreground text-sm mb-2">Nenhuma transação encontrada</p>
          <p className="text-xs text-muted-foreground">Faça sua primeira transação para ver o histórico</p>
          <p className="text-xs text-primary font-bold mt-2">📈 LINE CHART PRONTO</p>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-muted/20 to-muted/10">
        <div className="text-center">
          <p className="text-muted-foreground text-sm">Gerando dados históricos...</p>
          <p className="text-xs text-primary font-bold mt-1">📈 LINE CHART ELEGANTE</p>
        </div>
      </div>
    );
  }

  // Calculate if portfolio is trending up or down for color
  const isPositiveTrend = data.length > 1 ? 
    data[data.length - 1].value >= data[0].value : true;

  // Elegant gradient colors for the line
  const lineColor = isPositiveTrend ? "hsl(var(--primary))" : "hsl(var(--destructive))";

  console.log("📈📈📈 RENDERIZANDO LINE CHART (NÃO AREA!):", {
    lineColor, 
    trend: isPositiveTrend ? "positivo" : "negativo",
    dataPoints: data.length,
    renderKey
  });

  return (
    <div className="relative h-full w-full" key={renderKey}>
      {/* INDICADOR VISUAL SUPER EVIDENTE */}
      <div className="absolute top-2 left-2 z-20">
        <div className="bg-primary text-primary-foreground text-sm px-3 py-2 rounded-full border-2 border-primary shadow-lg animate-pulse">
          📈 LINE CHART ATIVO! ✨
        </div>
      </div>
      
      {/* Indicador de tipo de gráfico */}
      <div className="absolute top-2 right-2 z-20">
        <div className="bg-green-500 text-white text-xs px-2 py-1 rounded-full border border-green-400 shadow-md">
          LINHA (NÃO ÁREA)
        </div>
      </div>

      {/* Timestamp para debug */}
      <div className="absolute bottom-2 right-2 z-20">
        <div className="bg-background/80 text-foreground text-xs px-2 py-1 rounded border">
          {new Date().toLocaleTimeString()}
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height="100%">
        <LineChart 
          data={data} 
          margin={{ top: 30, right: 10, bottom: 30, left: 10 }}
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
          
          {/* AQUI ESTÁ O LINE COMPONENT - NÃO AREA! */}
          <Line
            type="monotone"
            dataKey="value"
            stroke="url(#lineGradientElegant)"
            strokeWidth={4}
            connectNulls={true}
            dot={false}
            activeDot={{ 
              r: 6, 
              strokeWidth: 3,
              stroke: "hsl(var(--background))",
              fill: lineColor,
              className: "drop-shadow-lg",
              style: {
                filter: "drop-shadow(0 0 8px rgba(0,0,0,0.2))"
              }
            }}
            animationDuration={1200}
            animationBegin={200}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

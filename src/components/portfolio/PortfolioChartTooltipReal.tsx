
import { TooltipProps } from "recharts";
import { TrendingUp, TrendingDown, Calendar, DollarSign } from "lucide-react";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";

interface CustomTooltipProps extends TooltipProps<number, string> {
  data?: Array<{ name: string; timestamp: number; value: number }>;
}

export const PortfolioChartTooltipReal = ({ 
  active, 
  payload, 
  label,
  data = []
}: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const currentValue = payload[0].value;
  const currentIndex = data.findIndex(item => item.name === label);
  
  // Calculate percentage change from first day (not previous day)
  let percentageChange = 0;
  let isPositive = true;
  let changeLabel = "Desde o início";
  
  if (currentIndex >= 0 && data.length > 1) {
    const firstValue = data[0].value;
    if (firstValue > 0) {
      percentageChange = ((currentValue! - firstValue) / firstValue) * 100;
      isPositive = percentageChange >= 0;
    }
  }

  // Format the date properly
  const formatDate = (dateStr: string) => {
    try {
      // dateStr is already in DD/MM format from the chart data
      const [day, month] = dateStr.split('/');
      const year = new Date().getFullYear();
      const date = new Date(year, parseInt(month) - 1, parseInt(day));
      
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-background/95 backdrop-blur-md border border-border/50 rounded-xl p-4 shadow-2xl min-w-[200px] animate-in fade-in-0 zoom-in-95">
      {/* Header with date */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/30">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">
          {formatDate(label || '')}
        </span>
      </div>

      {/* Portfolio value */}
      <div className="flex items-center gap-2 mb-2">
        <DollarSign className="w-4 h-4 text-primary" />
        <div>
          <p className="text-xs text-muted-foreground">Valor do Portfolio</p>
          <p className="text-lg font-bold text-foreground">
            {formatBrazilianCurrency(currentValue || 0)}
          </p>
        </div>
      </div>

      {/* Percentage change from start */}
      {data.length > 1 && (
        <div className="flex items-center gap-2">
          {isPositive ? (
            <TrendingUp className="w-4 h-4 text-green-500" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-500" />
          )}
          <div>
            <p className="text-xs text-muted-foreground">{changeLabel}</p>
            <p className={`text-sm font-semibold ${
              isPositive ? 'text-green-500' : 'text-red-500'
            }`}>
              {isPositive ? '+' : ''}{percentageChange.toFixed(2)}%
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

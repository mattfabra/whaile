
import { TooltipProps } from "recharts";
import { TrendingUp, TrendingDown, Calendar, DollarSign } from "lucide-react";
import { MoneyDisplay } from "@/components/common/MoneyDisplay";

interface CustomTooltipProps extends TooltipProps<number, string> {
  data?: Array<{ name: string; timestamp: number; value: number }>;
}

export const PortfolioChartTooltipModern = ({ 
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
  
  // Calculate percentage change from previous day
  let percentageChange = 0;
  let isPositive = true;
  
  if (currentIndex > 0 && data[currentIndex - 1]) {
    const previousValue = data[currentIndex - 1].value;
    percentageChange = ((currentValue! - previousValue) / previousValue) * 100;
    isPositive = percentageChange >= 0;
  }

  // Format the date in Portuguese
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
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
            <MoneyDisplay value={currentValue || 0} size="lg" stack />
          </p>
        </div>
      </div>

      {/* Percentage change */}
      {currentIndex > 0 && (
        <div className="flex items-center gap-2">
          {isPositive ? (
            <TrendingUp className="w-4 h-4 text-success" />
          ) : (
            <TrendingDown className="w-4 h-4 text-destructive" />
          )}
          <div>
            <p className="text-xs text-muted-foreground">Variação</p>
            <p className={`text-sm font-semibold ${
              isPositive ? 'text-success' : 'text-destructive'
            }`}>
              {isPositive ? '+' : ''}{percentageChange.toFixed(2)}%
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

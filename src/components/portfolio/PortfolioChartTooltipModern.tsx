
import { TooltipProps } from "recharts";
import { TrendingUp, TrendingDown, Calendar, DollarSign } from "lucide-react";
import { MoneyDisplay } from "@/components/common/MoneyDisplay";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

interface CustomTooltipProps extends TooltipProps<number, string> {
  data?: Array<{ name: string; timestamp: number; value: number }>;
}

export const PortfolioChartTooltipModern = ({ 
  active, 
  payload, 
  label,
  data = []
}: CustomTooltipProps) => {
  const { t, locale } = useLanguage();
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

  // A data vem do timestamp do ponto (o label é só um rótulo curto tipo "12/09",
  // que o Date() interpretava errado e virava "Invalid Date" ou um ano de 2001).
  const point = currentIndex >= 0 ? data[currentIndex] : undefined;
  const formattedDate = (() => {
    const ts = point?.timestamp;
    if (typeof ts === 'number' && Number.isFinite(ts)) {
      return new Date(ts).toLocaleDateString(intlLocale(locale), {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    return String(label ?? '');
  })();

  return (
    <div className="bg-background/95 backdrop-blur-md border border-border/50 rounded-xl p-4 shadow-2xl min-w-[200px] animate-in fade-in-0 zoom-in-95">
      {/* Header with date */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border/30">
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">
          {formattedDate}
        </span>
      </div>

      {/* Portfolio value */}
      <div className="flex items-center gap-2 mb-2">
        <DollarSign className="w-4 h-4 text-primary" />
        <div>
          <p className="text-xs text-muted-foreground">{t("portfolio.chartValue")}</p>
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
            <p className="text-xs text-muted-foreground">{t("portfolio.variation")}</p>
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

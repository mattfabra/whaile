import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity, Target, Award, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale } from '@/lib/i18n/messages';

interface AdvancedMetricsCardProps {
  totalValue: number;
  totalReturn: number;
  totalReturnPercentage: number;
  sharpeRatio: number;
  volatility: number;
  maxDrawdown: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  bestDay: { date: string; return: number };
  worstDay: { date: string; return: number };
  totalTrades: number;
  successfulTrades: number;
}

export const AdvancedMetricsCard = (props: AdvancedMetricsCardProps) => {
  const { locale, t } = useLanguage();
  const formatCurrency = (value: number) => 
    new Intl.NumberFormat(intlLocale(locale), { style: 'currency', currency: 'BRL' }).format(value);
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(intlLocale(locale));

  const formatPercent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Portfolio Value */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            {t("analytics.totalValue")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(props.totalValue)}</div>
          <div className={`text-sm flex items-center gap-1 mt-1 ${props.totalReturn >= 0 ? 'text-success' : 'text-destructive'}`}>
            {props.totalReturn >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {formatCurrency(props.totalReturn)} ({formatPercent(props.totalReturnPercentage)})
          </div>
        </CardContent>
      </Card>

      {/* Sharpe Ratio */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Sharpe Ratio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{props.sharpeRatio.toFixed(2)}</div>
          <Badge variant={props.sharpeRatio > 1 ? "default" : "secondary"} className="mt-1">
            {props.sharpeRatio > 2 ? t("analytics.sharpeExcellent") : props.sharpeRatio > 1 ? t("analytics.sharpeGood") : t("analytics.sharpeFair")}
          </Badge>
          <p className="text-xs text-muted-foreground mt-1">{t("analytics.riskAdjustedReturn")}</p>
        </CardContent>
      </Card>

      {/* Win Rate */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" />
            {t("analytics.winRate")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{props.winRate.toFixed(1)}%</div>
          <Progress value={props.winRate} className="mt-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {fillMessage(t("analytics.tradesOf"), props.successfulTrades, props.totalTrades)}
          </p>
        </CardContent>
      </Card>

      {/* Volatility */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            {t("analytics.volatility")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{props.volatility.toFixed(2)}%</div>
          <Badge variant={props.volatility < 15 ? "default" : props.volatility < 30 ? "secondary" : "destructive"} className="mt-1">
            {props.volatility < 15 ? t("analytics.volLow") : props.volatility < 30 ? t("analytics.volMedium") : t("analytics.volHigh")}
          </Badge>
          <p className="text-xs text-muted-foreground mt-1">{t("analytics.variationRisk")}</p>
        </CardContent>
      </Card>

      {/* Max Drawdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Max Drawdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">-{props.maxDrawdown.toFixed(2)}%</div>
          <Progress value={100 - props.maxDrawdown} className="mt-2" />
          <p className="text-xs text-muted-foreground mt-1">{t("analytics.maxDrawdownFromPeak")}</p>
        </CardContent>
      </Card>

      {/* Profit Factor */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Profit Factor</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {props.profitFactor === Infinity ? '∞' : props.profitFactor.toFixed(2)}
          </div>
          <Badge variant={props.profitFactor > 2 ? "default" : props.profitFactor > 1 ? "secondary" : "destructive"} className="mt-1">
            {props.profitFactor > 2 ? t("analytics.profitGreat") : props.profitFactor > 1 ? t("analytics.profitGood") : t("analytics.profitBad")}
          </Badge>
          <p className="text-xs text-muted-foreground mt-1">{t("analytics.profitLossRatio")}</p>
        </CardContent>
      </Card>

      {/* Best Day */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-success" />
            {t("analytics.bestDay")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-success">
            {formatPercent(props.bestDay.return)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDate(props.bestDay.date)}
          </p>
        </CardContent>
      </Card>

      {/* Worst Day */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-destructive" />
            {t("analytics.worstDay")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">
            {formatPercent(props.worstDay.return)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDate(props.worstDay.date)}
          </p>
        </CardContent>
      </Card>

      {/* Average Win/Loss */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">{t("analytics.avgWinLoss")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center">
            <div>
              <div className="text-lg font-bold text-success">{formatCurrency(props.avgWin)}</div>
              <p className="text-xs text-muted-foreground">{t("analytics.avgWin")}</p>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-destructive">{formatCurrency(props.avgLoss)}</div>
              <p className="text-xs text-muted-foreground">{t("analytics.avgLoss")}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PortfolioPerformanceChart } from "@/components/analytics/PortfolioPerformanceChart";
import { AssetAllocationChart } from "@/components/analytics/AssetAllocationChart";
import { TransactionHistoryTable } from "@/components/analytics/TransactionHistoryTable";
import { RiskMetricsCard } from "@/components/analytics/RiskMetricsCard";
import { usePortfolioAnalytics } from "@/hooks/usePortfolioAnalytics";
import { useWallet } from "@/contexts/WalletContext";
import { PortfolioAnalytics as PortfolioAnalyticsService } from "@/services/analytics/portfolioAnalytics";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { TrendingUp, TrendingDown, DollarSign, Activity, Award, AlertCircle } from "lucide-react";

export default function PortfolioAnalytics() {
  const { assets, transactions } = useWallet();
  const { metrics, allocation, historicalData, loading } = usePortfolioAnalytics();
  const rawRiskMetrics = PortfolioAnalyticsService.assessRisk(assets);
  
  // Transform risk metrics to match RiskMetricsCard interface
  const riskMetrics = {
    riskScore: rawRiskMetrics.riskScore,
    diversification: rawRiskMetrics.diversificationScore || 0,
    liquidity: rawRiskMetrics.liquidityScore || 0,
    concentration: rawRiskMetrics.concentrationRisk || 0,
  };

  if (loading || !metrics) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-[400px]" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Portfolio Analytics</h1>
        <p className="text-muted-foreground">
          Comprehensive analysis of your investment performance and risk metrics
        </p>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Value */}
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Total Value</p>
              <p className="text-2xl font-bold">${formatCurrency(metrics.totalValue)}</p>
            </div>
          </div>
          <div className={`flex items-center gap-1 mt-2 text-sm ${metrics.dailyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
            {metrics.dailyChange >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{metrics.dailyChange >= 0 ? '+' : ''}{metrics.dailyChange.toFixed(2)}% Today</span>
          </div>
        </Card>

        {/* Total Return */}
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10">
              <TrendingUp className="w-5 h-5 text-success" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Total Return</p>
              <p className="text-2xl font-bold">${formatCurrency(metrics.totalReturn)}</p>
            </div>
          </div>
          <div className={`flex items-center gap-1 mt-2 text-sm ${metrics.totalReturnPercent >= 0 ? 'text-success' : 'text-destructive'}`}>
            <span>{metrics.totalReturnPercent >= 0 ? '+' : ''}{metrics.totalReturnPercent.toFixed(2)}%</span>
          </div>
        </Card>

        {/* Sharpe Ratio */}
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-chart-2/10">
              <Activity className="w-5 h-5 text-chart-2" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Sharpe Ratio</p>
              <p className="text-2xl font-bold">{metrics.sharpeRatio.toFixed(2)}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Risk-adjusted returns</p>
        </Card>

        {/* Win Rate */}
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-chart-3/10">
              <Award className="w-5 h-5 text-chart-3" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Win Rate</p>
              <p className="text-2xl font-bold">{metrics.winRate.toFixed(1)}%</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Successful trades</p>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Performance Metrics</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Weekly Change</span>
              <span className={`font-semibold ${metrics.weeklyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                {metrics.weeklyChange >= 0 ? '+' : ''}{metrics.weeklyChange.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Monthly Change</span>
              <span className={`font-semibold ${metrics.monthlyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                {metrics.monthlyChange >= 0 ? '+' : ''}{metrics.monthlyChange.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Yearly Change</span>
              <span className={`font-semibold ${metrics.yearlyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                {metrics.yearlyChange >= 0 ? '+' : ''}{metrics.yearlyChange.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Volatility</span>
              <span className="font-semibold">{metrics.volatility.toFixed(2)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Max Drawdown</span>
              <span className="font-semibold text-destructive">-{metrics.maxDrawdown.toFixed(2)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Profit Factor</span>
              <span className="font-semibold">{metrics.profitFactor.toFixed(2)}</span>
            </div>
          </div>
        </Card>

        {/* Risk Metrics */}
        <RiskMetricsCard metrics={riskMetrics} />
      </div>

      {/* Performance Chart */}
      <PortfolioPerformanceChart data={historicalData} />

      {/* Asset Allocation */}
      {allocation.length > 0 && <AssetAllocationChart data={allocation} />}

      {/* Transaction History */}
      <TransactionHistoryTable />

      {/* Additional Insights */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Portfolio Insights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm font-medium mb-1">Best Performing Day</p>
            <p className="text-xl font-bold text-success">
              +${formatCurrency(metrics.bestDay)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm font-medium mb-1">Worst Performing Day</p>
            <p className="text-xl font-bold text-destructive">
              -${formatCurrency(Math.abs(metrics.worstDay))}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50">
            <p className="text-sm font-medium mb-1">Average Win</p>
            <p className="text-xl font-bold text-success">
              ${formatCurrency(metrics.averageWin)}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown, AlertTriangle, Target, Award, Activity } from 'lucide-react';
import { PortfolioAnalytics, BenchmarkComparison, MarketAlert } from '@/services/analytics/portfolioAnalytics';
import { useWallet } from '@/contexts/WalletContext';

export const RealTimeAnalytics = () => {
  const { assets, transactions } = useWallet();
  const [metrics, setMetrics] = useState<any>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkComparison[]>([]);
  const [alerts, setAlerts] = useState<MarketAlert[]>([]);
  const [riskMetrics, setRiskMetrics] = useState<any>(null);

  useEffect(() => {
    const updateAnalytics = () => {
      const portfolioMetrics = PortfolioAnalytics.calculateMetrics(assets, transactions);
      const riskAssessment = PortfolioAnalytics.assessRisk(assets);
      const benchmarkData = PortfolioAnalytics.getBenchmarkComparison(portfolioMetrics.yearlyChange);
      const marketAlerts = PortfolioAnalytics.generateAlerts(assets);

      setMetrics(portfolioMetrics);
      setRiskMetrics(riskAssessment);
      setBenchmarks(benchmarkData);
      setAlerts(marketAlerts);
    };

    updateAnalytics();
    const interval = setInterval(updateAnalytics, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [assets, transactions]);

  if (!metrics) return <div>Loading analytics...</div>;

  return (
    <div className="space-y-6">
      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sharpe Ratio</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{metrics.sharpeRatio.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.sharpeRatio > 1 ? 'Excellent' : metrics.sharpeRatio > 0.5 ? 'Good' : 'Poor'} risk-adjusted return
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{metrics.winRate.toFixed(1)}%</div>
            <Progress value={metrics.winRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Max Drawdown</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{metrics.maxDrawdown.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Largest peak-to-trough decline</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Volatility</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.volatility.toFixed(1)}%</div>
            <Badge variant={metrics.volatility < 20 ? 'secondary' : metrics.volatility < 40 ? 'outline' : 'destructive'}>
              {metrics.volatility < 20 ? 'Low' : metrics.volatility < 40 ? 'Medium' : 'High'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
          <TabsTrigger value="benchmarks">Benchmarks</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-sm">24H</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className={`text-xl font-bold ${metrics.dailyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {metrics.dailyChange >= 0 ? '+' : ''}{metrics.dailyChange.toFixed(2)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-sm">7D</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className={`text-xl font-bold ${metrics.weeklyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {metrics.weeklyChange >= 0 ? '+' : ''}{metrics.weeklyChange.toFixed(2)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-sm">30D</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className={`text-xl font-bold ${metrics.monthlyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {metrics.monthlyChange >= 0 ? '+' : ''}{metrics.monthlyChange.toFixed(2)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-sm">1Y</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className={`text-xl font-bold ${metrics.yearlyChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {metrics.yearlyChange >= 0 ? '+' : ''}{metrics.yearlyChange.toFixed(2)}%
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="risk" className="space-y-4">
          {riskMetrics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Risk Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{riskMetrics.riskScore.toFixed(0)}/100</div>
                  <Progress value={riskMetrics.riskScore} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {riskMetrics.riskScore < 30 ? 'Conservative' : 
                     riskMetrics.riskScore < 60 ? 'Moderate' : 'Aggressive'} risk profile
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Diversification</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{riskMetrics.diversificationScore.toFixed(0)}/100</div>
                  <Progress value={riskMetrics.diversificationScore} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Portfolio diversification score
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Liquidity Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{riskMetrics.liquidityScore.toFixed(0)}/100</div>
                  <Progress value={riskMetrics.liquidityScore} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    How quickly you can exit positions
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Concentration Risk</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{riskMetrics.concentrationRisk.toFixed(0)}%</div>
                  <Progress value={riskMetrics.concentrationRisk} className="mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Risk from over-concentration
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="benchmarks" className="space-y-4">
          <div className="space-y-4">
            {benchmarks.map((benchmark, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {benchmark.benchmarkName}
                    <Badge variant={benchmark.outperformance >= 0 ? 'default' : 'destructive'}>
                      {benchmark.outperformance >= 0 ? '+' : ''}{benchmark.outperformance.toFixed(2)}%
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Your Return</p>
                      <p className="font-semibold">{benchmark.portfolioReturn.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Benchmark</p>
                      <p className="font-semibold">{benchmark.benchmarkReturn.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Alpha</p>
                      <p className="font-semibold">{benchmark.alpha.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Beta</p>
                      <p className="font-semibold">{benchmark.beta.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <Card>
                <CardContent className="text-center py-6">
                  <p className="text-muted-foreground">No active alerts</p>
                </CardContent>
              </Card>
            ) : (
              alerts.map((alert) => (
                <Card key={alert.id} className={`border-l-4 ${
                  alert.severity === 'high' ? 'border-l-destructive' :
                  alert.severity === 'medium' ? 'border-l-warning' : 'border-l-success'
                }`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className={`h-4 w-4 ${
                          alert.severity === 'high' ? 'text-destructive' :
                          alert.severity === 'medium' ? 'text-warning' : 'text-success'
                        }`} />
                        <CardTitle className="text-sm">{alert.title}</CardTitle>
                      </div>
                      <Badge variant="outline">{alert.asset}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{alert.timestamp.toLocaleString()}</span>
                      {alert.actionable && (
                        <Badge variant="secondary">Action Required</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
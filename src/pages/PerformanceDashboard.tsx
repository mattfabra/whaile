import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Zap, TrendingUp, Gauge, RefreshCw } from 'lucide-react';
import { dexMonitoringService } from '@/services/monitoring/dexMonitoringService';
import { performanceMonitor } from '@/services/monitoring/performanceMonitor';
import { cacheManager } from '@/utils/cacheManager';
import { useWebVitals } from '@/hooks/useWebVitals';

export default function PerformanceDashboard() {
  const [dexMetrics, setDexMetrics] = useState(dexMonitoringService.getMetrics());
  const [gasPrices, setGasPrices] = useState(dexMonitoringService.getGasPrices());
  const [webVitals, setWebVitals] = useState<any[]>([]);
  const [cacheStats, setCacheStats] = useState(cacheManager.getStats());

  useWebVitals((metric) => {
    setWebVitals(prev => {
      const filtered = prev.filter(m => m.name !== metric.name);
      return [...filtered, metric];
    });
  });

  const refreshMetrics = () => {
    setDexMetrics(dexMonitoringService.getMetrics());
    setGasPrices(dexMonitoringService.getGasPrices());
    setCacheStats(cacheManager.getStats());
    dexMonitoringService.updateGasPrices().then(setGasPrices);
  };

  useEffect(() => {
    const interval = setInterval(refreshMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good': return 'default';
      case 'needs-improvement': return 'secondary';
      case 'poor': return 'destructive';
      default: return 'outline';
    }
  };

  const formatValue = (name: string, value: number) => {
    if (name === 'CLS') return value.toFixed(3);
    return `${Math.round(value)}ms`;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Performance Dashboard</h1>
          <p className="text-muted-foreground">Real-time monitoring and optimization metrics</p>
        </div>
        <Button onClick={refreshMetrics} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="dex" className="space-y-4">
        <TabsList>
          <TabsTrigger value="dex">DEX Metrics</TabsTrigger>
          <TabsTrigger value="vitals">Web Vitals</TabsTrigger>
          <TabsTrigger value="cache">Cache</TabsTrigger>
          <TabsTrigger value="gas">Gas Prices</TabsTrigger>
        </TabsList>

        <TabsContent value="dex" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Swaps</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dexMetrics.swapCount}</div>
                <p className="text-xs text-muted-foreground">
                  Success rate: {dexMonitoringService.getSuccessRate().toFixed(1)}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${dexMetrics.totalVolume.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">
                  {dexMetrics.uniqueUsers} unique users
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Slippage</CardTitle>
                <Gauge className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dexMetrics.averageSlippage.toFixed(2)}%</div>
                <p className="text-xs text-muted-foreground">
                  Lower is better
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Gas Used</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Math.round(dexMetrics.averageGasUsed)}</div>
                <p className="text-xs text-muted-foreground">
                  {dexMetrics.failedTransactions} failed txs
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="vitals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Core Web Vitals</CardTitle>
              <CardDescription>Real-time performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              {webVitals.length === 0 ? (
                <p className="text-muted-foreground">Collecting metrics...</p>
              ) : (
                <div className="space-y-3">
                  {webVitals.map((metric) => (
                    <div key={metric.name} className="flex items-center justify-between">
                      <span className="font-medium">{metric.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">
                          {formatValue(metric.name, metric.value)}
                        </span>
                        <Badge variant={getRatingColor(metric.rating)}>
                          {metric.rating}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cache" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cache Statistics</CardTitle>
              <CardDescription>In-memory cache performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Cached Entries</span>
                  <span className="text-2xl font-bold">{cacheStats.size}</span>
                </div>
                <div className="space-y-2">
                  <span className="text-sm font-medium">Cached Keys:</span>
                  <div className="grid gap-2">
                    {cacheStats.keys.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No cached data</p>
                    ) : (
                      cacheStats.keys.map(key => (
                        <Badge key={key} variant="outline" className="justify-start">
                          {key}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
                <Button 
                  onClick={() => {
                    cacheManager.clear();
                    setCacheStats(cacheManager.getStats());
                  }} 
                  variant="destructive" 
                  size="sm"
                >
                  Clear Cache
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gas" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gas Prices</CardTitle>
              <CardDescription>Current network gas prices in Gwei</CardDescription>
            </CardHeader>
            <CardContent>
              {gasPrices ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Fast</span>
                    <Badge variant="default">{gasPrices.fast} Gwei</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Standard</span>
                    <Badge variant="secondary">{gasPrices.standard} Gwei</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Slow</span>
                    <Badge variant="outline">{gasPrices.slow} Gwei</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Last updated: {new Date(gasPrices.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground">Loading gas prices...</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

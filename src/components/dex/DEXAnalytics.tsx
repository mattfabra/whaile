import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, DollarSign, Activity, Users, Table as TableIcon, Award, BarChart3 } from "lucide-react";
import { swapService } from "@/services/dex/swapService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { VolumeChart } from "./charts/VolumeChart";
import { TVLChart } from "./charts/TVLChart";
import { PoolPerformanceChart } from "./charts/PoolPerformanceChart";
import { TopPools } from "./analytics/TopPools";
import { RecentTradesTable } from "./analytics/RecentTradesTable";
import { LPProfitTracker } from "./analytics/LPProfitTracker";

interface AnalyticsData {
  totalValueLocked: number;
  volume24h: number;
  fees24h: number;
  totalPools: number;
}

export const DEXAnalytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalValueLocked: 0,
    volume24h: 0,
    fees24h: 0,
    totalPools: 0
  });
  const [loading, setLoading] = useState(true);
  const [volumeData, setVolumeData] = useState<Array<{ date: string; volume: number }>>([]);
  const [tvlData, setTvlData] = useState<Array<{ date: string; tvl: number }>>([]);

  useEffect(() => {
    loadAnalytics();
    generateMockChartData();
  }, []);

  const generateMockChartData = () => {
    // Generate last 30 days of data
    const days = 30;
    const volume: Array<{ date: string; volume: number }> = [];
    const tvl: Array<{ date: string; tvl: number }> = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      volume.push({
        date: dateStr,
        volume: Math.random() * 500000 + 200000
      });

      tvl.push({
        date: dateStr,
        tvl: Math.random() * 3000000 + 1000000
      });
    }

    setVolumeData(volume);
    setTvlData(tvl);
  };

  const loadAnalytics = async () => {
    try {
      const data = await swapService.getPoolAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded mb-2"></div>
                <div className="h-8 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Tabs defaultValue="overview" className="space-y-6">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:w-auto">
        <TabsTrigger value="overview" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Overview
        </TabsTrigger>
        <TabsTrigger value="pools" className="flex items-center gap-2">
          <TableIcon className="h-4 w-4" />
          Top Pools
        </TabsTrigger>
        <TabsTrigger value="trades" className="flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Recent Trades
        </TabsTrigger>
        <TabsTrigger value="profit" className="flex items-center gap-2">
          <Award className="h-4 w-4" />
          LP Tracker
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value Locked</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${formatCurrency(analytics.totalValueLocked, 0)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">24h Volume</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${formatCurrency(analytics.volume24h, 0)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Pools</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalPools}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">24h Fees</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${formatCurrency(analytics.fees24h, 0)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VolumeChart data={volumeData} />
        <TVLChart data={tvlData} />
      </div>

        <PoolPerformanceChart />
      </TabsContent>

      <TabsContent value="pools" className="space-y-6">
        <TopPools />
      </TabsContent>

      <TabsContent value="trades" className="space-y-6">
        <RecentTradesTable />
      </TabsContent>

      <TabsContent value="profit" className="space-y-6">
        <LPProfitTracker />
      </TabsContent>
    </Tabs>
  );
};
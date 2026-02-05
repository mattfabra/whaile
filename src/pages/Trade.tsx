import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEXSwap } from "@/components/dex/DEXSwap";
import { LiquidityPools } from "@/components/dex/LiquidityPools";
import { TransactionHistory } from "@/components/dex/TransactionHistory";
import { NetworkBadge } from "@/components/dex/NetworkBadge";
import { CryptoMarket } from "@/components/trading/crypto-market/CryptoMarket";
import { TrendingUp, Droplets, BarChart3 } from "lucide-react";
import { useDEXStats } from "@/hooks/useDEXStats";
import { formatCurrency } from "@/utils/cryptoFormatters";

export default function Trade() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(tabFromUrl || "swap");
  const { stats, loading: statsLoading } = useDEXStats();

  // Sync tab with URL
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["swap", "liquidity", "market"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">
              Trade
            </h1>
            <p className="text-lg text-muted-foreground">
              Swap tokens, provide liquidity, and explore the market
            </p>
          </div>
          <NetworkBadge />
        </div>

        {/* Main Trade Interface */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
            <TabsTrigger value="swap" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span>Swap</span>
            </TabsTrigger>
            <TabsTrigger value="liquidity" className="flex items-center gap-2">
              <Droplets className="h-4 w-4" />
              <span>Liquidity</span>
            </TabsTrigger>
            <TabsTrigger value="market" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span>Market</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="swap" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <DEXSwap />
              </div>
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Market Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {statsLoading ? (
                      <>
                        <div className="h-6 bg-muted animate-pulse rounded" />
                        <div className="h-6 bg-muted animate-pulse rounded" />
                        <div className="h-6 bg-muted animate-pulse rounded" />
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">24h Volume</span>
                          <span className="font-medium">${formatCurrency(stats.volume24h, 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Value Locked</span>
                          <span className="font-medium">${formatCurrency(stats.totalValueLocked, 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Active Pools</span>
                          <span className="font-medium">{stats.totalPools}</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
                <TransactionHistory />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="liquidity" className="space-y-6">
            <LiquidityPools />
          </TabsContent>

          <TabsContent value="market" className="space-y-6">
            <Card className="p-6">
              <CryptoMarket />
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

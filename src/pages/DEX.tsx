import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEXSwap } from "@/components/dex/DEXSwap";
import { LiquidityPools } from "@/components/dex/LiquidityPools";
import { GovernancePanel } from "@/components/dex/GovernancePanel";
import { DEXAnalytics } from "@/components/dex/DEXAnalytics";
import { TransactionHistory } from "@/components/dex/TransactionHistory";
import { FarmingPools } from "@/components/dex/FarmingPools";
import { NetworkBadge } from "@/components/dex/NetworkBadge";
import { TrendingUp, Droplets, Vote, BarChart3, Sprout } from "lucide-react";
import { useDEXStats } from "@/hooks/useDEXStats";
import { formatCurrency } from "@/utils/cryptoFormatters";

export default function DEX() {
  const [activeTab, setActiveTab] = useState("swap");
  const { stats, loading: statsLoading } = useDEXStats();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">
              Decentralized Exchange
            </h1>
            <p className="text-lg text-muted-foreground">
              Trade, provide liquidity, and participate in governance
            </p>
          </div>
          <NetworkBadge />
        </div>

        {/* Main DEX Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 lg:w-auto">
            <TabsTrigger value="swap" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <TrendingUp className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Swap</span>
            </TabsTrigger>
            <TabsTrigger value="liquidity" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Droplets className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Liquidity</span>
            </TabsTrigger>
            <TabsTrigger value="farming" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Sprout className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Farming</span>
            </TabsTrigger>
            <TabsTrigger value="governance" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Vote className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Governance</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <BarChart3 className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Analytics</span>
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

          <TabsContent value="farming" className="space-y-6">
            <FarmingPools />
          </TabsContent>

          <TabsContent value="governance" className="space-y-6">
            <GovernancePanel />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <DEXAnalytics />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
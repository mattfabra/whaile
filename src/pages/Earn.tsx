import React, { Suspense, lazy, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Coins, Sprout, Gift, Zap } from "lucide-react";

// Lazy load heavy components
const StakingContent = lazy(() => import("@/components/earn/StakingContent"));
const FarmingContent = lazy(() => import("@/components/earn/FarmingContent"));
const RewardsContent = lazy(() => import("@/components/earn/RewardsContent"));
const BoostsContent = lazy(() => import("@/components/earn/BoostsContent"));

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

export default function Earn() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(tabFromUrl || "staking");

  // Sync tab with URL
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["staking", "farming", "rewards", "boosts"].includes(tabParam)) {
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
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Earn</h1>
          <p className="text-lg text-muted-foreground">
            Stake tokens, farm LP rewards, and boost your earnings
          </p>
        </div>

        {/* Main Earn Interface */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="staking" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Coins className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Staking</span>
            </TabsTrigger>
            <TabsTrigger value="farming" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Sprout className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Farming</span>
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Gift className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Rewards</span>
            </TabsTrigger>
            <TabsTrigger value="boosts" className="flex items-center gap-1 text-xs md:text-sm md:gap-2">
              <Zap className="h-3 w-3 md:h-4 md:w-4" />
              <span className="truncate">Boosts</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="staking" className="space-y-6">
            <Suspense fallback={<LoadingFallback />}>
              <StakingContent />
            </Suspense>
          </TabsContent>

          <TabsContent value="farming" className="space-y-6">
            <Suspense fallback={<LoadingFallback />}>
              <FarmingContent />
            </Suspense>
          </TabsContent>

          <TabsContent value="rewards" className="space-y-6">
            <Suspense fallback={<LoadingFallback />}>
              <RewardsContent />
            </Suspense>
          </TabsContent>

          <TabsContent value="boosts" className="space-y-6">
            <Suspense fallback={<LoadingFallback />}>
              <BoostsContent />
            </Suspense>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

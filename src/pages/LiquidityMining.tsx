import React, { Suspense, lazy } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';

// Lazy load components to isolate potential errors
const RewardsDashboard = lazy(() => import('@/components/dex/mining/RewardsDashboard').then(m => ({ default: m.RewardsDashboard })));
const BoostManager = lazy(() => import('@/components/dex/mining/BoostManager').then(m => ({ default: m.BoostManager })));
const FarmingPools = lazy(() => import('@/components/dex/FarmingPools').then(m => ({ default: m.FarmingPools })));

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

const LiquidityMining = () => {
  return (
    <div className="container mx-auto py-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Liquidity Mining</h1>
        <p className="text-muted-foreground">
          Earn WHAILE rewards by providing liquidity and staking LP tokens
        </p>
      </div>

      <Tabs defaultValue="rewards" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rewards">My Rewards</TabsTrigger>
          <TabsTrigger value="boosts">Boosts</TabsTrigger>
          <TabsTrigger value="pools">Mining Pools</TabsTrigger>
        </TabsList>

        <TabsContent value="rewards" className="mt-6">
          <Suspense fallback={<LoadingFallback />}>
            <RewardsDashboard />
          </Suspense>
        </TabsContent>

        <TabsContent value="boosts" className="mt-6">
          <Suspense fallback={<LoadingFallback />}>
            <BoostManager />
          </Suspense>
        </TabsContent>

        <TabsContent value="pools" className="mt-6">
          <Suspense fallback={<LoadingFallback />}>
            <FarmingPools />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LiquidityMining;

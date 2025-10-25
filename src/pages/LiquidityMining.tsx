import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RewardsDashboard } from '@/components/dex/mining/RewardsDashboard';
import { BoostManager } from '@/components/dex/mining/BoostManager';
import { FarmingPools } from '@/components/dex/FarmingPools';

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
          <RewardsDashboard />
        </TabsContent>

        <TabsContent value="boosts" className="mt-6">
          <BoostManager />
        </TabsContent>

        <TabsContent value="pools" className="mt-6">
          <FarmingPools />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LiquidityMining;

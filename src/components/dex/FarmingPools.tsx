import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useFarming } from '@/hooks/useFarming';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Droplets, Clock, Gift } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export const FarmingPools = () => {
  const { pools, userPositions, loading, stake, unstake, claimRewards } = useFarming();
  const [selectedPool, setSelectedPool] = useState<string | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [isStaking, setIsStaking] = useState(true);
  const [showDialog, setShowDialog] = useState(false);

  const handleStake = async () => {
    if (!selectedPool || !stakeAmount) return;
    
    setShowDialog(false);
    if (isStaking) {
      await stake(selectedPool, stakeAmount);
    } else {
      await unstake(selectedPool, stakeAmount);
    }
    setStakeAmount('');
    setSelectedPool(null);
  };

  const handleClaim = async (farmId: string) => {
    await claimRewards(farmId);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-60" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all">All Farms</TabsTrigger>
          <TabsTrigger value="my-positions">My Positions</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4 mt-6">
          {pools.map((pool) => (
            <Card key={pool.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Droplets className="w-5 h-5" />
                      {pool.poolName}
                    </CardTitle>
                    <CardDescription>
                      Earn {pool.rewardToken} rewards by staking LP tokens
                    </CardDescription>
                  </div>
                  <Badge variant={pool.isActive ? 'default' : 'secondary'}>
                    {pool.isActive ? 'Active' : 'Ended'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">APY</p>
                    <p className="text-2xl font-bold text-green-500">
                      {pool.apy.toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Staked</p>
                    <p className="text-xl font-semibold">
                      ${pool.totalStakedUSD.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Reward Rate</p>
                    <p className="text-xl font-semibold">
                      {pool.rewardRate} {pool.rewardToken}/day
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <div className="flex items-center gap-1 text-sm">
                      <Clock className="w-4 h-4" />
                      <span>{Math.ceil((pool.endTime.getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days left</span>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={() => {
                    setSelectedPool(pool.id);
                    setIsStaking(true);
                    setShowDialog(true);
                  }}
                  className="w-full"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Stake LP Tokens
                </Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="my-positions" className="space-y-4 mt-6">
          {userPositions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Droplets className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No Farming Positions</h3>
                <p className="text-muted-foreground mb-4">
                  Start earning rewards by staking your LP tokens
                </p>
              </CardContent>
            </Card>
          ) : (
            userPositions.map((position) => (
              <Card key={position.id}>
                <CardHeader>
                  <CardTitle>{position.poolName}</CardTitle>
                  <CardDescription>
                    Deposited {new Date(position.depositTime).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Staked Amount</p>
                      <p className="text-xl font-semibold">
                        ${position.stakedUSD.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pending Rewards</p>
                      <p className="text-xl font-semibold text-green-500">
                        {parseFloat(position.pendingRewards).toFixed(4)} WHAILE
                      </p>
                      <p className="text-xs text-muted-foreground">
                        ${position.pendingRewardsUSD.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">APY</p>
                      <p className="text-xl font-semibold text-green-500">
                        {position.apy.toFixed(2)}%
                      </p>
                    </div>
                    <div className="flex items-end">
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => handleClaim(position.farmId)}
                      >
                        <Gift className="w-4 h-4 mr-2" />
                        Claim Rewards
                      </Button>
                    </div>
                  </div>

                  <Button 
                    variant="secondary"
                    onClick={() => {
                      setSelectedPool(position.farmId);
                      setIsStaking(false);
                      setShowDialog(true);
                    }}
                    className="w-full"
                  >
                    Unstake LP Tokens
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isStaking ? 'Stake' : 'Unstake'} LP Tokens</DialogTitle>
            <DialogDescription>
              {isStaking ? 'Stake your LP tokens to earn rewards' : 'Unstake your LP tokens'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                placeholder="0.0"
                value={stakeAmount}
                onChange={(e) => setStakeAmount(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleStake} className="flex-1">
                {isStaking ? 'Stake' : 'Unstake'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

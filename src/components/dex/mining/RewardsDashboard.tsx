import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLiquidityMining } from '@/hooks/useLiquidityMining';
import { Skeleton } from '@/components/ui/skeleton';
import { Gift, TrendingUp, Zap, Clock, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export const RewardsDashboard = () => {
  const { rewards, summary, loading, claimRewards, claimAllRewards } = useLiquidityMining();

  const unclaimedRewards = rewards.filter(r => !r.claimed);
  const claimedRewards = rewards.filter(r => r.claimed);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Gift className="w-4 h-4" />
              Total Earned
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.totalEarned.toFixed(4)} WHAILE
            </div>
            <div className="text-sm text-muted-foreground">
              ≈ ${(summary.totalEarned * 5).toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Check className="w-4 h-4" />
              Claimed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">
              {summary.totalClaimed.toFixed(4)} WHAILE
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Pending
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">
              {summary.totalPending.toFixed(4)} WHAILE
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Boost Multiplier
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-500">
              {summary.totalBoostMultiplier.toFixed(2)}x
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Claim All Button */}
      {unclaimedRewards.length > 0 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  {unclaimedRewards.length} Unclaimed Reward{unclaimedRewards.length !== 1 ? 's' : ''}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Total: {summary.totalPending.toFixed(4)} WHAILE
                </p>
              </div>
              <Button onClick={() => claimAllRewards()}>
                <Gift className="w-4 h-4 mr-2" />
                Claim All
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Unclaimed Rewards */}
      {unclaimedRewards.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Unclaimed Rewards</CardTitle>
            <CardDescription>
              Rewards ready to be claimed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {unclaimedRewards.map((reward) => (
              <div
                key={reward.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold">{reward.poolName}</h4>
                    <Badge variant="secondary">{reward.apy.toFixed(2)}% APY</Badge>
                    {reward.boostMultiplier > 1 && (
                      <Badge variant="default" className="bg-purple-500">
                        {reward.boostMultiplier.toFixed(2)}x Boost
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {formatDistanceToNow(reward.periodEnd, { addSuffix: true })}
                  </div>
                </div>
                <div className="text-right mr-4">
                  <div className="text-xl font-bold text-green-500">
                    +{parseFloat(reward.rewardAmount).toFixed(4)}
                  </div>
                  <div className="text-sm text-muted-foreground">WHAILE</div>
                </div>
                <Button
                  size="sm"
                  onClick={() => claimRewards([reward.id])}
                >
                  Claim
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Claimed Rewards History */}
      {claimedRewards.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Claimed Rewards History</CardTitle>
            <CardDescription>
              Your reward claim history
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {claimedRewards.slice(0, 10).map((reward) => (
              <div
                key={reward.id}
                className="flex items-center justify-between p-4 border rounded-lg opacity-60"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold">{reward.poolName}</h4>
                    <Badge variant="outline">
                      <Check className="w-3 h-3 mr-1" />
                      Claimed
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Claimed {reward.claimedAt && formatDistanceToNow(reward.claimedAt, { addSuffix: true })}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold">
                    +{parseFloat(reward.rewardAmount).toFixed(4)}
                  </div>
                  <div className="text-sm text-muted-foreground">WHAILE</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {rewards.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Gift className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Rewards Yet</h3>
            <p className="text-muted-foreground mb-4">
              Start providing liquidity to earn mining rewards
            </p>
            <Button>
              <TrendingUp className="w-4 h-4 mr-2" />
              Add Liquidity
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

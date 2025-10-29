import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sprout, TrendingUp, Loader2 } from 'lucide-react';
import { FarmingPool, useYieldFarming } from '@/hooks/useYieldFarming';
import { Progress } from '@/components/ui/progress';

interface YieldFarmingCardProps {
  pool: FarmingPool;
}

export const YieldFarmingCard = ({ pool }: YieldFarmingCardProps) => {
  const [stakeAmount, setStakeAmount] = useState('');
  const { stake, harvest, isStaking, isHarvesting } = useYieldFarming();

  const handleStake = async () => {
    if (!stakeAmount || parseFloat(stakeAmount) <= 0) return;
    const success = await stake(pool.id, stakeAmount);
    if (success) setStakeAmount('');
  };

  const handleHarvest = () => {
    harvest(pool.id);
  };

  const apyColor = pool.apy > 100 ? 'text-success' : 
                   pool.apy > 50 ? 'text-primary' : 'text-muted-foreground';

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Sprout className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">{pool.name}</h3>
            <p className="text-sm text-muted-foreground">
              {pool.tokenA}/{pool.tokenB}
            </p>
          </div>
        </div>
        <Badge className={apyColor}>
          <TrendingUp className="h-3 w-3 mr-1" />
          {pool.apy.toFixed(1)}% APY
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-muted-foreground">TVL</p>
          <p className="font-semibold">${pool.tvl.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Your Stake</p>
          <p className="font-semibold">{pool.userStaked} LP</p>
        </div>
      </div>

      {parseFloat(pool.pendingRewards) > 0 && (
        <div className="p-4 bg-success/10 rounded-lg space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Pending Rewards</span>
            <span className="font-semibold text-success">
              {parseFloat(pool.pendingRewards).toFixed(4)} WHAI
            </span>
          </div>
          <Button
            onClick={handleHarvest}
            disabled={isHarvesting}
            size="sm"
            className="w-full"
          >
            {isHarvesting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Harvest'}
          </Button>
        </div>
      )}

      <div className="space-y-2">
        <Input
          type="number"
          placeholder="Amount to stake"
          value={stakeAmount}
          onChange={(e) => setStakeAmount(e.target.value)}
        />
        <Button
          onClick={handleStake}
          disabled={!stakeAmount || isStaking}
          className="w-full"
        >
          {isStaking ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          Stake LP Tokens
        </Button>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Pool Weight</span>
          <span>{pool.allocPoint}%</span>
        </div>
        <Progress value={pool.allocPoint} className="h-1" />
      </div>
    </Card>
  );
};

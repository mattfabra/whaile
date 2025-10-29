import { Header } from '@/components/layout/Header';
import { YieldFarmingCard } from '@/components/mining/YieldFarmingCard';
import { useYieldFarming } from '@/hooks/useYieldFarming';
import { Card } from '@/components/ui/card';
import { Sprout, TrendingUp, DollarSign } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const Farming = () => {
  const { pools, isLoading } = useYieldFarming();

  const totalTVL = pools.reduce((sum, pool) => sum + pool.tvl, 0);
  const avgAPY = pools.length > 0 
    ? pools.reduce((sum, pool) => sum + pool.apy, 0) / pools.length 
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Yield Farming</h1>
          <p className="text-muted-foreground">
            Stake LP tokens to earn WHAI rewards
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total TVL</p>
                <p className="text-2xl font-bold">
                  ${totalTVL.toLocaleString()}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-success/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Average APY</p>
                <p className="text-2xl font-bold text-success">
                  {avgAPY.toFixed(1)}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Sprout className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Pools</p>
                <p className="text-2xl font-bold">{pools.length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Pools Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[400px]" />
            ))
          ) : (
            pools.map((pool) => (
              <YieldFarmingCard key={pool.id} pool={pool} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Farming;

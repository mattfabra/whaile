import { useState, useEffect } from 'react';
import { farmingService, FarmingPool, UserFarmingPosition } from '@/services/dex/farmingService';
import { toast } from 'sonner';

export const useFarming = () => {
  const [pools, setPools] = useState<FarmingPool[]>([]);
  const [userPositions, setUserPositions] = useState<UserFarmingPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [poolsData, positionsData] = await Promise.all([
        farmingService.getFarmingPools(),
        farmingService.getUserFarmingPositions()
      ]);
      setPools(poolsData);
      setUserPositions(positionsData);
    } catch (err) {
      console.error('Error loading farming data:', err);
      setError('Failed to load farming data');
    } finally {
      setLoading(false);
    }
  };

  const stake = async (farmId: string, amount: string) => {
    const result = await farmingService.stakeLPTokens(farmId, amount);
    
    if (result.success) {
      toast.success('LP tokens staked successfully');
      await loadData();
    } else {
      toast.error(result.error || 'Failed to stake LP tokens');
    }
    
    return result;
  };

  const unstake = async (farmId: string, amount: string) => {
    const result = await farmingService.unstakeLPTokens(farmId, amount);
    
    if (result.success) {
      toast.success('LP tokens unstaked successfully');
      await loadData();
    } else {
      toast.error(result.error || 'Failed to unstake LP tokens');
    }
    
    return result;
  };

  const claimRewards = async (farmId: string) => {
    const result = await farmingService.claimRewards(farmId);
    
    if (result.success) {
      toast.success(`Claimed ${result.rewards} WHAILE rewards`);
      await loadData();
    } else {
      toast.error(result.error || 'Failed to claim rewards');
    }
    
    return result;
  };

  useEffect(() => {
    loadData();
  }, []);

  return {
    pools,
    userPositions,
    loading,
    error,
    loadData,
    stake,
    unstake,
    claimRewards
  };
};

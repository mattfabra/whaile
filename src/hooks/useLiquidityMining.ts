import { useState, useEffect } from 'react';
import { liquidityMiningService, MiningReward, BoostInfo, RewardSummary } from '@/services/dex/liquidityMiningService';
import { toast } from 'sonner';

export const useLiquidityMining = () => {
  const [rewards, setRewards] = useState<MiningReward[]>([]);
  const [boosts, setBoosts] = useState<BoostInfo[]>([]);
  const [summary, setSummary] = useState<RewardSummary>({
    totalEarned: 0,
    totalClaimed: 0,
    totalPending: 0,
    averageAPY: 0,
    totalBoostMultiplier: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [rewardsData, boostsData, summaryData] = await Promise.all([
        liquidityMiningService.getUserRewards(),
        liquidityMiningService.getUserBoosts(),
        liquidityMiningService.getRewardSummary()
      ]);

      setRewards(rewardsData);
      setBoosts(boostsData);
      setSummary(summaryData);
    } catch (err) {
      console.error('Error loading mining data:', err);
      setError('Failed to load mining data');
    } finally {
      setLoading(false);
    }
  };

  const claimRewards = async (rewardIds: string[]) => {
    const result = await liquidityMiningService.claimRewards(rewardIds);
    
    if (result.success) {
      toast.success('Rewards claimed successfully!');
      await loadData();
    } else {
      toast.error(result.error || 'Failed to claim rewards');
    }
    
    return result;
  };

  const claimAllRewards = async () => {
    const result = await liquidityMiningService.claimAllRewards();
    
    if (result.success) {
      if (result.totalClaimed > 0) {
        toast.success(`Claimed ${result.totalClaimed.toFixed(4)} WHAILE!`);
        await loadData();
      } else {
        toast.info('No rewards to claim');
      }
    } else {
      toast.error(result.error || 'Failed to claim rewards');
    }
    
    return result;
  };

  const applyTimeLockBoost = async (lockDays: number) => {
    const result = await liquidityMiningService.applyTimeLockBoost(lockDays);
    
    if (result.success) {
      toast.success(`Time lock boost applied! ${result.multiplier}x multiplier`);
      await loadData();
    } else {
      toast.error(result.error || 'Failed to apply boost');
    }
    
    return result;
  };

  useEffect(() => {
    loadData();
  }, []);

  return {
    rewards,
    boosts,
    summary,
    loading,
    error,
    loadData,
    claimRewards,
    claimAllRewards,
    applyTimeLockBoost
  };
};

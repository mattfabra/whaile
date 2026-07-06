import { supabase } from '@/integrations/supabase/client';

export interface MiningReward {
  id: string;
  userId: string;
  positionId: string;
  poolId: string;
  poolName: string;
  rewardAmount: string;
  rewardToken: string;
  claimed: boolean;
  claimedAt?: Date;
  periodStart: Date;
  periodEnd: Date;
  apy: number;
  boostMultiplier: number;
}

export interface BoostInfo {
  id: string;
  boostType: 'time_lock' | 'large_stake' | 'early_bird' | 'loyalty';
  multiplier: number;
  startDate: Date;
  endDate?: Date;
  isActive: boolean;
  metadata: any;
}

export interface RewardSummary {
  totalEarned: number;
  totalClaimed: number;
  totalPending: number;
  averageAPY: number;
  totalBoostMultiplier: number;
}

class LiquidityMiningService {
  async getUserRewards(): Promise<MiningReward[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: rewards, error } = await supabase
        .from('liquidity_mining_rewards')
        .select(`
          *,
          pools (
            name
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (rewards || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        positionId: r.position_id,
        poolId: r.pool_id,
        poolName: r.pools?.name || 'Unknown Pool',
        rewardAmount: r.reward_amount.toString(),
        rewardToken: r.reward_token,
        claimed: r.claimed,
        claimedAt: r.claimed_at ? new Date(r.claimed_at) : undefined,
        periodStart: new Date(r.period_start),
        periodEnd: new Date(r.period_end),
        apy: parseFloat(r.apy?.toString() || '0'),
        boostMultiplier: parseFloat(r.boost_multiplier?.toString() || '1')
      }));
    } catch (error) {
      console.error('Error getting user rewards:', error);
      return [];
    }
  }

  async getRewardSummary(): Promise<RewardSummary> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return {
          totalEarned: 0,
          totalClaimed: 0,
          totalPending: 0,
          averageAPY: 0,
          totalBoostMultiplier: 1
        };
      }

      const { data: rewards } = await supabase
        .from('liquidity_mining_rewards')
        .select('reward_amount, claimed, apy, boost_multiplier')
        .eq('user_id', user.id);

      if (!rewards || rewards.length === 0) {
        return {
          totalEarned: 0,
          totalClaimed: 0,
          totalPending: 0,
          averageAPY: 0,
          totalBoostMultiplier: 1
        };
      }

      const totalEarned = rewards.reduce((sum, r) => sum + parseFloat(r.reward_amount.toString()), 0);
      const totalClaimed = rewards
        .filter(r => r.claimed)
        .reduce((sum, r) => sum + parseFloat(r.reward_amount.toString()), 0);
      const totalPending = totalEarned - totalClaimed;
      const averageAPY = rewards.reduce((sum, r) => sum + parseFloat(r.apy?.toString() || '0'), 0) / rewards.length;
      
      const { data: boosts } = await supabase
        .from('mining_boosts')
        .select('multiplier')
        .eq('user_id', user.id)
        .eq('is_active', true);

      const totalBoostMultiplier = (boosts || []).reduce(
        (sum, b) => sum + parseFloat(b.multiplier?.toString() || '1'), 
        0
      ) || 1;

      return {
        totalEarned,
        totalClaimed,
        totalPending,
        averageAPY,
        totalBoostMultiplier
      };
    } catch (error) {
      console.error('Error getting reward summary:', error);
      return {
        totalEarned: 0,
        totalClaimed: 0,
        totalPending: 0,
        averageAPY: 0,
        totalBoostMultiplier: 1
      };
    }
  }

  async claimRewards(rewardIds: string[]): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const { error } = await supabase
        .from('liquidity_mining_rewards')
        .update({
          claimed: true,
          claimed_at: new Date().toISOString()
        })
        .in('id', rewardIds)
        .eq('user_id', user.id)
        .eq('claimed', false);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Error claiming rewards:', error);
      return { success: false, error: 'Failed to claim rewards' };
    }
  }

  async claimAllRewards(): Promise<{ success: boolean; totalClaimed: number; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, totalClaimed: 0, error: 'Not authenticated' };
      }

      // Get unclaimed rewards
      const { data: rewards } = await supabase
        .from('liquidity_mining_rewards')
        .select('id, reward_amount')
        .eq('user_id', user.id)
        .eq('claimed', false);

      if (!rewards || rewards.length === 0) {
        return { success: true, totalClaimed: 0 };
      }

      const rewardIds = rewards.map(r => r.id);
      const totalClaimed = rewards.reduce((sum, r) => sum + parseFloat(r.reward_amount.toString()), 0);

      const { error } = await supabase
        .from('liquidity_mining_rewards')
        .update({
          claimed: true,
          claimed_at: new Date().toISOString()
        })
        .in('id', rewardIds);

      if (error) throw error;

      return { success: true, totalClaimed };
    } catch (error) {
      console.error('Error claiming all rewards:', error);
      return { success: false, totalClaimed: 0, error: 'Failed to claim rewards' };
    }
  }

  async getUserBoosts(): Promise<BoostInfo[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: boosts, error } = await supabase
        .from('mining_boosts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (boosts || []).map((b: any) => ({
        id: b.id,
        boostType: b.boost_type,
        multiplier: parseFloat(b.multiplier.toString()),
        startDate: new Date(b.start_date),
        endDate: b.end_date ? new Date(b.end_date) : undefined,
        isActive: b.is_active,
        metadata: b.metadata
      }));
    } catch (error) {
      console.error('Error getting user boosts:', error);
      return [];
    }
  }

  async applyTimeLockBoost(lockDays: number): Promise<{ success: boolean; multiplier?: number; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const { data, error } = await supabase.rpc('apply_time_lock_boost', {
        p_user_id: user.id,
        p_lock_days: lockDays
      });

      if (error) throw error;

      return { success: true, multiplier: parseFloat(data?.toString() || '1') };
    } catch (error) {
      console.error('Error applying time lock boost:', error);
      return { success: false, error: 'Failed to apply boost' };
    }
  }

  async getRewardDistributionHistory(): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('reward_distribution_history')
        .select('*')
        .order('distribution_timestamp', { ascending: false })
        .limit(30);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting distribution history:', error);
      return [];
    }
  }

  async triggerRewardDistribution(): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('distribute-mining-rewards');

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Error triggering reward distribution:', error);
      return { success: false, error: 'Failed to distribute rewards' };
    }
  }
}

export const liquidityMiningService = new LiquidityMiningService();

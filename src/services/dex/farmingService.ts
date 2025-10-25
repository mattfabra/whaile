import { supabase } from '@/integrations/supabase/client';

export interface FarmingPool {
  id: string;
  poolId: string;
  poolName: string;
  token0Symbol: string;
  token1Symbol: string;
  rewardToken: string;
  rewardRate: number; // rewards per day
  totalStaked: number;
  totalStakedUSD: number;
  apy: number;
  startTime: Date;
  endTime: Date;
  isActive: boolean;
}

export interface UserFarmingPosition {
  id: string;
  farmId: string;
  poolName: string;
  stakedAmount: string;
  stakedUSD: number;
  pendingRewards: string;
  pendingRewardsUSD: number;
  apy: number;
  depositTime: Date;
}

class FarmingService {
  async getFarmingPools(): Promise<FarmingPool[]> {
    try {
      const { data: pools } = await supabase
        .from('pools')
        .select('*')
        .eq('is_active', true)
        .eq('pool_type', 'swap');

      if (!pools) return [];

      // Convert pools to farming pools
      return pools.map((pool: any) => ({
        id: `farm-${pool.id}`,
        poolId: pool.id,
        poolName: pool.name,
        token0Symbol: pool.token0_symbol,
        token1Symbol: pool.token1_symbol,
        rewardToken: 'WHAILE',
        rewardRate: 100, // 100 WHAILE per day
        totalStaked: parseFloat(pool.total_value_locked) || 0,
        totalStakedUSD: parseFloat(pool.total_value_locked) || 0,
        apy: parseFloat(pool.apy) || 0,
        startTime: new Date(pool.created_at),
        endTime: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        isActive: true
      }));
    } catch (error) {
      console.error('Error getting farming pools:', error);
      return [];
    }
  }

  async getUserFarmingPositions(): Promise<UserFarmingPosition[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: positions } = await supabase
        .from('positions')
        .select(`
          id,
          amount,
          current_value,
          pending_rewards,
          apy,
          opened_at,
          pool_id,
          pools (
            name,
            token0_symbol,
            token1_symbol
          )
        `)
        .eq('user_id', user.id)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      if (!positions) return [];

      return positions.map((pos: any) => ({
        id: pos.id,
        farmId: `farm-${pos.pool_id}`,
        poolName: pos.pools.name,
        stakedAmount: pos.amount.toString(),
        stakedUSD: parseFloat(pos.current_value) || 0,
        pendingRewards: pos.pending_rewards?.toString() || '0',
        pendingRewardsUSD: parseFloat(pos.pending_rewards) * 5 || 0, // Mock price $5
        apy: parseFloat(pos.apy) || 0,
        depositTime: new Date(pos.opened_at)
      }));
    } catch (error) {
      console.error('Error getting user farming positions:', error);
      return [];
    }
  }

  async stakeLPTokens(
    farmId: string,
    amount: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      // In production, this would interact with the farming contract
      // For now, we just verify the position exists
      
      const poolId = farmId.replace('farm-', '');
      
      const { data: position, error } = await supabase
        .from('positions')
        .select('id')
        .eq('pool_id', poolId)
        .eq('user_id', user.id)
        .eq('position_type', 'liquidity')
        .eq('is_active', true)
        .single();

      if (error || !position) throw new Error('Position not found');

      return { success: true };
    } catch (error) {
      console.error('Error staking LP tokens:', error);
      return { success: false, error: 'Failed to stake LP tokens' };
    }
  }

  async unstakeLPTokens(
    farmId: string,
    amount: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const poolId = farmId.replace('farm-', '');
      
      const { data: position, error } = await supabase
        .from('positions')
        .select('id')
        .eq('pool_id', poolId)
        .eq('user_id', user.id)
        .eq('position_type', 'liquidity')
        .eq('is_active', true)
        .single();

      if (error || !position) throw new Error('Position not found');

      return { success: true };
    } catch (error) {
      console.error('Error unstaking LP tokens:', error);
      return { success: false, error: 'Failed to unstake LP tokens' };
    }
  }

  async claimRewards(
    farmId: string
  ): Promise<{ success: boolean; rewards?: string; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const poolId = farmId.replace('farm-', '');

      // Get pending rewards
      const { data: position } = await supabase
        .from('positions')
        .select('pending_rewards')
        .eq('pool_id', poolId)
        .eq('user_id', user.id)
        .single();

      if (!position) {
        return { success: false, error: 'Position not found' };
      }

      const rewards = position.pending_rewards?.toString() || '0';

      // Reset pending rewards
      await supabase
        .from('positions')
        .update({ pending_rewards: 0 })
        .eq('pool_id', poolId)
        .eq('user_id', user.id);

      return { success: true, rewards };
    } catch (error) {
      console.error('Error claiming rewards:', error);
      return { success: false, error: 'Failed to claim rewards' };
    }
  }

  calculatePendingRewards(
    stakedAmount: number,
    rewardRate: number,
    stakeDuration: number // in days
  ): number {
    return (stakedAmount * rewardRate * stakeDuration) / 100;
  }

  calculateAPY(
    rewardRate: number,
    totalStaked: number,
    rewardTokenPrice: number = 5 // $5 default
  ): number {
    if (totalStaked === 0) return 0;
    
    const dailyRewards = rewardRate;
    const annualRewards = dailyRewards * 365;
    const annualRewardsUSD = annualRewards * rewardTokenPrice;
    
    return (annualRewardsUSD / totalStaked) * 100;
  }
}

export const farmingService = new FarmingService();

import { ethers } from 'ethers';
import { supabase } from '@/integrations/supabase/client';

export interface LPTokenBalance {
  poolId: string;
  poolName: string;
  token0Symbol: string;
  token1Symbol: string;
  lpBalance: string;
  lpBalanceUSD: number;
  shareOfPool: number;
  token0Amount: string;
  token1Amount: string;
}

export interface LPTokenTransfer {
  id: string;
  poolId: string;
  from: string;
  to: string;
  amount: string;
  timestamp: Date;
  txHash: string;
}

class LPTokenService {
  async getLPTokenBalance(
    poolId: string,
    userAddress: string
  ): Promise<string> {
    try {
      // Get user's position in this pool
      const { data: positions } = await supabase
        .from('positions')
        .select('amount')
        .eq('pool_id', poolId)
        .eq('user_id', userAddress)
        .eq('position_type', 'liquidity')
        .eq('is_active', true)
        .single();

      return positions?.amount?.toString() || '0';
    } catch (error) {
      console.error('Error getting LP balance:', error);
      return '0';
    }
  }

  async getAllLPTokenBalances(
    userAddress: string
  ): Promise<LPTokenBalance[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: positions } = await supabase
        .from('positions')
        .select(`
          amount,
          current_value,
          pool_id,
          pools (
            name,
            token0_symbol,
            token1_symbol,
            reserve0,
            reserve1,
            total_value_locked
          )
        `)
        .eq('user_id', user.id)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      if (!positions) return [];

      return positions.map((pos: any) => {
        const pool = pos.pools;
        const totalSupply = parseFloat(pool.total_value_locked?.toString() || '1');
        const lpBalance = parseFloat(pos.amount) || 0;
        const shareOfPool = (lpBalance / totalSupply) * 100;

        const token0Amount = ((parseFloat(pool.reserve0?.toString() || '0')) * shareOfPool / 100).toFixed(6);
        const token1Amount = ((parseFloat(pool.reserve1?.toString() || '0')) * shareOfPool / 100).toFixed(6);

        return {
          poolId: pos.pool_id,
          poolName: pool.name,
          token0Symbol: pool.token0_symbol,
          token1Symbol: pool.token1_symbol,
          lpBalance: pos.amount.toString(),
          lpBalanceUSD: parseFloat(pos.current_value) || 0,
          shareOfPool,
          token0Amount,
          token1Amount
        };
      });
    } catch (error) {
      console.error('Error getting all LP balances:', error);
      return [];
    }
  }

  async getPoolShare(
    poolId: string,
    lpBalance: string
  ): Promise<number> {
    try {
      const { data: pool } = await supabase
        .from('pools')
        .select('total_value_locked')
        .eq('id', poolId)
        .single();

      if (!pool) return 0;

      const totalSupply = parseFloat(pool.total_value_locked?.toString() || '1');
      const balance = parseFloat(lpBalance) || 0;

      return (balance / totalSupply) * 100;
    } catch (error) {
      console.error('Error calculating pool share:', error);
      return 0;
    }
  }

  async getUnderlyingTokenAmounts(
    poolId: string,
    lpBalance: string
  ): Promise<{ token0Amount: string; token1Amount: string }> {
    try {
      const { data: pool } = await supabase
        .from('pools')
        .select('reserve0, reserve1, total_value_locked')
        .eq('id', poolId)
        .single();

      if (!pool) {
        return { token0Amount: '0', token1Amount: '0' };
      }

      const shareOfPool = await this.getPoolShare(poolId, lpBalance);
      
      const token0Amount = ((parseFloat(pool.reserve0?.toString() || '0')) * shareOfPool / 100).toFixed(6);
      const token1Amount = ((parseFloat(pool.reserve1?.toString() || '0')) * shareOfPool / 100).toFixed(6);

      return { token0Amount, token1Amount };
    } catch (error) {
      console.error('Error calculating underlying amounts:', error);
      return { token0Amount: '0', token1Amount: '0' };
    }
  }

  async getLPTokenTransfers(
    poolId: string,
    userAddress: string
  ): Promise<LPTokenTransfer[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .in('transaction_type', ['add_liquidity', 'remove_liquidity'])
        .order('created_at', { ascending: false });

      if (!transactions) return [];

      return transactions.map((tx: any) => ({
        id: tx.id,
        poolId,
        from: tx.transaction_type === 'add_liquidity' ? user.id : poolId,
        to: tx.transaction_type === 'add_liquidity' ? poolId : user.id,
        amount: tx.from_amount?.toString() || '0',
        timestamp: new Date(tx.created_at),
        txHash: tx.tx_hash || ''
      }));
    } catch (error) {
      console.error('Error getting LP transfers:', error);
      return [];
    }
  }
}

export const lpTokenService = new LPTokenService();

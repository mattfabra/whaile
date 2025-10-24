import { supabase } from '@/integrations/supabase/client';
import { LiquidityPool } from '@/types/contracts';

export class PoolService {
  async getAllPools(): Promise<LiquidityPool[]> {
    try {
      const { data, error } = await supabase
        .from('pools')
        .select('*')
        .eq('pool_type', 'swap')
        .eq('is_active', true)
        .order('total_value_locked', { ascending: false });

      if (error) throw error;

      const poolsWithUserData = await Promise.all((data || []).map(async (pool) => ({
        id: pool.id,
        token0: {
          address: pool.token0_address,
          symbol: pool.token0_symbol,
          name: pool.token0_symbol,
          decimals: 18
        },
        token1: {
          address: pool.token1_address,
          symbol: pool.token1_symbol,
          name: pool.token1_symbol,
          decimals: 18
        },
        reserve0: pool.reserve0?.toString() || '0',
        reserve1: pool.reserve1?.toString() || '0',
        totalSupply: (pool.reserve0 + pool.reserve1)?.toString() || '0',
        fee: pool.fee_rate * 100, // Convert to percentage
        apy: pool.apy || 0,
        tvl: pool.total_value_locked || 0,
        volume24h: pool.volume_24h || 0,
        myLiquidity: await this.getUserLiquidityInPool(pool.id),
        myShare: await this.getUserShareInPool(pool.id)
      })));
      
      return poolsWithUserData;
    } catch (error) {
      console.error('Error fetching pools:', error);
      return [];
    }
  }

  async getPoolByTokens(token0: string, token1: string): Promise<LiquidityPool | null> {
    try {
      const { data, error } = await supabase
        .rpc('get_pool_by_tokens', { 
          p_token0: token0, 
          p_token1: token1 
        });

      if (error || !data || data.length === 0) return null;

      const pool = data[0];
      return {
        id: pool.id,
        token0: {
          address: pool.token0_address,
          symbol: pool.token0_symbol,
          name: pool.token0_symbol,
          decimals: 18
        },
        token1: {
          address: pool.token1_address,
          symbol: pool.token1_symbol,
          name: pool.token1_symbol,
          decimals: 18
        },
        reserve0: pool.reserve0?.toString() || '0',
        reserve1: pool.reserve1?.toString() || '0',
        totalSupply: (pool.reserve0 + pool.reserve1)?.toString() || '0',
        fee: pool.fee_rate * 100,
        apy: pool.apy || 0,
        tvl: pool.total_value_locked || 0,
        volume24h: pool.volume_24h || 0,
        myLiquidity: await this.getUserLiquidityInPool(pool.id),
        myShare: await this.getUserShareInPool(pool.id)
      };
    } catch (error) {
      console.error('Error getting pool by tokens:', error);
      return null;
    }
  }

  async addLiquidity(
    poolId: string,
    token0Amount: string,
    token1Amount: string
  ): Promise<{ success: boolean; error?: string; lpTokens?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get pool data
      const { data: pool, error: poolError } = await supabase
        .from('pools')
        .select('*')
        .eq('id', poolId)
        .single();

      if (poolError || !pool) {
        return { success: false, error: 'Pool not found' };
      }

      // Calculate LP tokens (simplified)
      const lpTokens = Math.sqrt(parseFloat(token0Amount) * parseFloat(token1Amount));

      // Create position record
      const { error: positionError } = await supabase
        .from('positions')
        .insert({
          user_id: user.id,
          pool_id: poolId,
          position_type: 'liquidity',
          asset_symbol: `${pool.token0_symbol}/${pool.token1_symbol}`,
          amount: lpTokens,
          initial_value: parseFloat(token0Amount) + parseFloat(token1Amount),
          current_value: parseFloat(token0Amount) + parseFloat(token1Amount)
        });

      if (positionError) throw positionError;

      // Update pool reserves
      const newReserve0 = parseFloat(pool.reserve0.toString()) + parseFloat(token0Amount);
      const newReserve1 = parseFloat(pool.reserve1.toString()) + parseFloat(token1Amount);

      const { error: updateError } = await supabase
        .from('pools')
        .update({
          reserve0: newReserve0,
          reserve1: newReserve1,
          total_value_locked: newReserve0 + newReserve1,
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId);

      if (updateError) throw updateError;

      // Record transaction
      await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: pool.token0_symbol,
          to_asset: pool.token1_symbol,
          from_amount: parseFloat(token0Amount),
          to_amount: parseFloat(token1Amount),
          status: 'confirmed'
        });

      return { 
        success: true, 
        lpTokens: lpTokens.toString() 
      };
    } catch (error) {
      console.error('Error adding liquidity:', error);
      return { success: false, error: 'Failed to add liquidity' };
    }
  }

  async removeLiquidity(
    poolId: string,
    lpTokens: string
  ): Promise<{ success: boolean; error?: string; token0Amount?: string; token1Amount?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get pool and position data
      const { data: pool, error: poolError } = await supabase
        .from('pools')
        .select('*')
        .eq('id', poolId)
        .single();

      if (poolError || !pool) {
        return { success: false, error: 'Pool not found' };
      }

      // Calculate token amounts to return (simplified)
      const lpTokensFloat = parseFloat(lpTokens);
      const totalSupply = parseFloat(pool.reserve0.toString()) + parseFloat(pool.reserve1.toString());
      const share = lpTokensFloat / totalSupply;
      
      const token0Amount = parseFloat(pool.reserve0.toString()) * share;
      const token1Amount = parseFloat(pool.reserve1.toString()) * share;

      // Update position
      const { error: positionError } = await supabase
        .from('positions')
        .update({
          is_active: false,
          closed_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('pool_id', poolId)
        .eq('position_type', 'liquidity');

      if (positionError) throw positionError;

      // Update pool reserves
      const { error: updateError } = await supabase
        .from('pools')
        .update({
          reserve0: parseFloat(pool.reserve0.toString()) - token0Amount,
          reserve1: parseFloat(pool.reserve1.toString()) - token1Amount,
          total_value_locked: (parseFloat(pool.reserve0.toString()) - token0Amount) + (parseFloat(pool.reserve1.toString()) - token1Amount),
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId);

      if (updateError) throw updateError;

      // Record transaction
      await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: `${pool.token0_symbol}/${pool.token1_symbol}`,
          from_amount: lpTokensFloat,
          status: 'confirmed'
        });

      return { 
        success: true, 
        token0Amount: token0Amount.toString(),
        token1Amount: token1Amount.toString()
      };
    } catch (error) {
      console.error('Error removing liquidity:', error);
      return { success: false, error: 'Failed to remove liquidity' };
    }
  }

  async getUserLiquidityPositions(userId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('positions')
        .select(`
          *,
          pools:pool_id(*)
        `)
        .eq('user_id', userId)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching user positions:', error);
      return [];
    }
  }

  private async getUserLiquidityInPool(poolId: string): Promise<string> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return '0';

      const { data, error } = await supabase
        .from('positions')
        .select('current_value')
        .eq('user_id', user.id)
        .eq('pool_id', poolId)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      if (error) throw error;

      const totalLiquidity = data.reduce((sum, pos) => sum + (pos.current_value || 0), 0);
      return totalLiquidity.toString();
    } catch (error) {
      console.error('Error getting user liquidity:', error);
      return '0';
    }
  }

  private async getUserShareInPool(poolId: string): Promise<number> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 0;

      const { data: userPositions, error: userError } = await supabase
        .from('positions')
        .select('amount')
        .eq('user_id', user.id)
        .eq('pool_id', poolId)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      const { data: pool, error: poolError } = await supabase
        .from('pools')
        .select('total_value_locked')
        .eq('id', poolId)
        .single();

      if (userError || poolError || !pool) return 0;

      const userAmount = userPositions.reduce((sum, pos) => sum + (pos.amount || 0), 0);
      const totalSupply = pool.total_value_locked || 1;
      
      return (userAmount / totalSupply) * 100;
    } catch (error) {
      console.error('Error calculating user share:', error);
      return 0;
    }
  }

  // ========== REAL DEX INTEGRATION METHODS ==========

  /**
   * Add liquidity using real smart contracts
   */
  async addLiquidityReal(
    poolId: string,
    token0Amount: string,
    token1Amount: string,
    signer: any,
    chainId: number
  ): Promise<{ success: boolean; error?: string; lpTokens?: string; txHash?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get pool data
      const { data: pool, error: poolError } = await supabase
        .from('pools')
        .select('*')
        .eq('id', poolId)
        .single();

      if (poolError || !pool) {
        return { success: false, error: 'Pool not found' };
      }

      // Import services dynamically to avoid circular dependencies
      const { tokenMappingService } = await import('./tokenMappingService');
      const { TokenService } = await import('../wallet/tokenService');
      const { whaileContractsService } = await import('../contracts/whaileContracts');

      // Get token addresses
      const token0Address = tokenMappingService.getTokenAddress(pool.token0_symbol, chainId);
      const token1Address = tokenMappingService.getTokenAddress(pool.token1_symbol, chainId);

      // Get user address
      const userAddress = await signer.getAddress();

      // Check balances (TokenService is a static class)
      const balance0 = await TokenService.getTokenBalance(token0Address, userAddress, chainId.toString());
      const balance1 = await TokenService.getTokenBalance(token1Address, userAddress, chainId.toString());

      if (parseFloat(balance0.balance) < parseFloat(token0Amount)) {
        return { success: false, error: `Insufficient ${pool.token0_symbol} balance` };
      }

      if (parseFloat(balance1.balance) < parseFloat(token1Amount)) {
        return { success: false, error: `Insufficient ${pool.token1_symbol} balance` };
      }

      // Get router address
      const { getContractAddresses } = await import('@/config/contractAddresses');
      const addresses = getContractAddresses(chainId);
      if (!addresses) {
        return { success: false, error: 'Network not supported' };
      }

      // Check and approve token0 if needed
      const allowance0 = await TokenService.getAllowance(
        token0Address,
        userAddress,
        addresses.WhaileRouter,
        chainId.toString()
      );

      if (parseFloat(allowance0) < parseFloat(token0Amount)) {
        console.log('Approving token0...');
        const approveTx0 = await TokenService.approveToken(
          signer,
          token0Address,
          addresses.WhaileRouter,
          token0Amount,
          chainId.toString()
        );
        await approveTx0.wait();
      }

      // Check and approve token1 if needed
      const allowance1 = await TokenService.getAllowance(
        token1Address,
        userAddress,
        addresses.WhaileRouter,
        chainId.toString()
      );

      if (parseFloat(allowance1) < parseFloat(token1Amount)) {
        console.log('Approving token1...');
        const approveTx1 = await TokenService.approveToken(
          signer,
          token1Address,
          addresses.WhaileRouter,
          token1Amount,
          chainId.toString()
        );
        await approveTx1.wait();
      }

      // Add liquidity on-chain
      console.log('Adding liquidity on-chain...');
      const tx = await whaileContractsService.addLiquidity(
        token0Address,
        token1Address,
        token0Amount,
        token1Amount,
        0.5 // 0.5% slippage
      );

      // Wait for confirmation
      const receipt = await tx.wait();
      console.log('Liquidity added:', receipt.hash);

      // Get LP tokens received
      const lpBalance = await whaileContractsService.getLPBalance(
        token0Address,
        token1Address,
        userAddress
      );

      // Calculate LP tokens added (difference would be better, but we'll use the returned value)
      const lpTokens = Math.sqrt(parseFloat(token0Amount) * parseFloat(token1Amount));

      // Update Supabase with real data
      const { error: positionError } = await supabase
        .from('positions')
        .insert({
          user_id: user.id,
          pool_id: poolId,
          position_type: 'liquidity',
          asset_symbol: `${pool.token0_symbol}/${pool.token1_symbol}`,
          amount: lpTokens,
          initial_value: parseFloat(token0Amount) + parseFloat(token1Amount),
          current_value: parseFloat(token0Amount) + parseFloat(token1Amount)
        });

      if (positionError) {
        console.warn('Failed to update position in Supabase:', positionError);
      }

      // Update pool reserves
      const newReserve0 = parseFloat(pool.reserve0.toString()) + parseFloat(token0Amount);
      const newReserve1 = parseFloat(pool.reserve1.toString()) + parseFloat(token1Amount);

      await supabase
        .from('pools')
        .update({
          reserve0: newReserve0,
          reserve1: newReserve1,
          total_value_locked: newReserve0 + newReserve1,
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId);

      // Record transaction
      await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: pool.token0_symbol,
          to_asset: pool.token1_symbol,
          from_amount: parseFloat(token0Amount),
          to_amount: parseFloat(token1Amount),
          tx_hash: receipt.hash,
          status: 'confirmed'
        });

      return {
        success: true,
        lpTokens: lpBalance,
        txHash: receipt.hash
      };
    } catch (error: any) {
      console.error('Error adding liquidity (real):', error);
      return { 
        success: false, 
        error: error.message || 'Failed to add liquidity on-chain' 
      };
    }
  }

  /**
   * Remove liquidity using real smart contracts
   */
  async removeLiquidityReal(
    poolId: string,
    lpTokens: string,
    signer: any,
    chainId: number
  ): Promise<{ success: boolean; error?: string; token0Amount?: string; token1Amount?: string; txHash?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get pool data
      const { data: pool, error: poolError } = await supabase
        .from('pools')
        .select('*')
        .eq('id', poolId)
        .single();

      if (poolError || !pool) {
        return { success: false, error: 'Pool not found' };
      }

      // Import services
      const { tokenMappingService } = await import('./tokenMappingService');
      const { TokenService } = await import('../wallet/tokenService');
      const { whaileContractsService } = await import('../contracts/whaileContracts');

      // Get token addresses
      const token0Address = tokenMappingService.getTokenAddress(pool.token0_symbol, chainId);
      const token1Address = tokenMappingService.getTokenAddress(pool.token1_symbol, chainId);

      // Get user address
      const userAddress = await signer.getAddress();

      // Check LP balance
      const lpBalance = await whaileContractsService.getLPBalance(
        token0Address,
        token1Address,
        userAddress
      );

      if (parseFloat(lpBalance) < parseFloat(lpTokens)) {
        return { success: false, error: 'Insufficient LP token balance' };
      }

      // Get router address
      const { getContractAddresses } = await import('@/config/contractAddresses');
      const addresses = getContractAddresses(chainId);
      if (!addresses) {
        return { success: false, error: 'Network not supported' };
      }

      // Get pair address for approval
      const pairAddress = await whaileContractsService.getPairAddress(token0Address, token1Address);

      // Approve LP tokens
      const allowance = await TokenService.getAllowance(
        pairAddress,
        userAddress,
        addresses.WhaileRouter,
        chainId.toString()
      );

      if (parseFloat(allowance) < parseFloat(lpTokens)) {
        console.log('Approving LP tokens...');
        const approveTx = await TokenService.approveToken(
          signer,
          pairAddress,
          addresses.WhaileRouter,
          lpTokens,
          chainId.toString()
        );
        await approveTx.wait();
      }

      // Remove liquidity on-chain
      console.log('Removing liquidity on-chain...');
      const tx = await whaileContractsService.removeLiquidity(
        token0Address,
        token1Address,
        lpTokens,
        0.5 // 0.5% slippage
      );

      // Wait for confirmation
      const receipt = await tx.wait();
      console.log('Liquidity removed:', receipt.hash);

      // Calculate amounts received (simplified - in production would parse from receipt)
      const lpTokensFloat = parseFloat(lpTokens);
      const totalSupply = parseFloat(pool.reserve0.toString()) + parseFloat(pool.reserve1.toString());
      const share = lpTokensFloat / totalSupply;
      
      const token0Amount = parseFloat(pool.reserve0.toString()) * share;
      const token1Amount = parseFloat(pool.reserve1.toString()) * share;

      // Update position in Supabase
      await supabase
        .from('positions')
        .update({
          is_active: false,
          closed_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('pool_id', poolId)
        .eq('position_type', 'liquidity');

      // Update pool reserves
      await supabase
        .from('pools')
        .update({
          reserve0: parseFloat(pool.reserve0.toString()) - token0Amount,
          reserve1: parseFloat(pool.reserve1.toString()) - token1Amount,
          total_value_locked: (parseFloat(pool.reserve0.toString()) - token0Amount) + (parseFloat(pool.reserve1.toString()) - token1Amount),
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId);

      // Record transaction
      await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: `${pool.token0_symbol}/${pool.token1_symbol}`,
          from_amount: lpTokensFloat,
          tx_hash: receipt.hash,
          status: 'confirmed'
        });

      return {
        success: true,
        token0Amount: token0Amount.toString(),
        token1Amount: token1Amount.toString(),
        txHash: receipt.hash
      };
    } catch (error: any) {
      console.error('Error removing liquidity (real):', error);
      return { 
        success: false, 
        error: error.message || 'Failed to remove liquidity on-chain' 
      };
    }
  }
}

export const poolService = new PoolService();
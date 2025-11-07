import { LiquidityPool, SwapQuote, LiquidityPosition, TokenInfo } from '@/types/contracts';
import { poolService } from '@/services/dex/poolService';
import { swapService } from '@/services/dex/swapService';
import { realDexService } from '@/services/dex/realDexService';
import { getContractConfig, SUPPORTED_TOKENS } from './contractConfig';
import { ethers } from 'ethers';

// This service now acts as a wrapper that can use either real DEX or Supabase fallback
class DEXService {
  private config = getContractConfig();
  private useRealDex: boolean = false;
  private signer: ethers.Signer | null = null;

  /**
   * Enable real DEX integration
   */
  enableRealDex(signer: ethers.Signer | null) {
    this.useRealDex = !!signer;
    this.signer = signer;
  }

  /**
   * Disable real DEX integration (fallback to Supabase)
   */
  disableRealDex() {
    this.useRealDex = false;
    this.signer = null;
  }

  async getAllPools(): Promise<LiquidityPool[]> {
    const pools = await poolService.getAllPools();
    // Add network info to pools - for now using 'ethereum' as default
    return pools.map(pool => ({ ...pool, network: pool.network || 'ethereum' }));
  }

  async getPool(poolId: string): Promise<LiquidityPool | null> {
    const pools = await this.getAllPools();
    return pools.find(pool => pool.id === poolId) || null;
  }

  async getPoolByTokens(token0: string, token1: string): Promise<LiquidityPool | null> {
    return await poolService.getPoolByTokens(token0, token1);
  }

  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<SwapQuote | null> {
    // Try real DEX first if enabled
    if (this.useRealDex) {
      try {
        const realQuote = await realDexService.getSwapQuote(tokenIn, tokenOut, amountIn);
        if (realQuote) return realQuote;
      } catch (error) {
        console.error('Real DEX quote failed, falling back to Supabase:', error);
      }
    }
    
    // Fallback to Supabase
    return await swapService.getSwapQuote(tokenIn, tokenOut, amountIn);
  }

  /**
   * Create a new pool
   */
  async createPool(
    token0: string,
    token1: string,
    chainId?: number
  ): Promise<{ success: boolean; error?: string; poolAddress?: string; txHash?: string }> {
    // If real DEX mode and signer available
    if (this.useRealDex && this.signer) {
      const result = await poolService.createPool(
        token0,
        token1,
        this.signer,
        chainId
      );

      if (result.success && result.txHash) {
        window.dispatchEvent(
          new CustomEvent('pool-created', {
            detail: {
              token0,
              token1,
              txHash: result.txHash,
              poolAddress: result.poolAddress
            }
          })
        );
      }

      return result;
    }

    // Fallback: Supabase only
    return await poolService.createPool(token0, token1);
  }

  async executeSwap(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    amountOutMin: string,
    slippage: number = 0.5
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    // Get chainId from signer
    let chainId: number | undefined;
    if (this.signer) {
      try {
        const network = await this.signer.provider?.getNetwork();
        chainId = network ? Number(network.chainId) : undefined;
      } catch (error) {
        console.error('Failed to get chainId:', error);
      }
    }

    // Use real DEX if enabled and signer is available
    if (this.useRealDex && this.signer) {
      try {
        const result = await realDexService.executeSwap(
          this.signer,
          tokenIn,
          tokenOut,
          amountIn,
          amountOutMin,
          slippage
        );
        
        if (result.success) {
          // Dispatch event for wallet update
          window.dispatchEvent(new CustomEvent('dex-swap-completed', {
            detail: { tokenIn, tokenOut, amountIn, amountOutMin }
          }));
        }
        
        return result;
      } catch (error: any) {
        console.error('Real DEX swap failed:', error);
        return {
          success: false,
          error: error.message || 'Real DEX swap failed'
        };
      }
    }
    
    // Fallback to Supabase swap with blockchain if possible
    const result = await swapService.executeSwap(
      tokenIn,
      tokenOut,
      amountIn,
      amountOutMin,
      this.signer,
      chainId
    );
    
    if (result.success) {
      window.dispatchEvent(new CustomEvent('dex-swap-completed', {
        detail: { tokenIn, tokenOut, amountIn, amountOutMin }
      }));
    }
    
    return result;
  }

  async addLiquidity(
    token0: string,
    token1: string,
    amount0: string,
    amount1: string,
    chainId?: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    // First find the pool
    const pool = await poolService.getPoolByTokens(token0, token1);
    if (!pool) {
      return { success: false, error: 'Pool not found for token pair' };
    }

    // Use real DEX if enabled and signer is available
    if (this.useRealDex && this.signer && chainId) {
      try {
        const result = await poolService.addLiquidityReal(
          pool.id,
          amount0,
          amount1,
          this.signer,
          chainId
        );
        
        if (result.success) {
          window.dispatchEvent(new CustomEvent('liquidity-added', {
            detail: { token0, token1, amount0, amount1, txHash: result.txHash }
          }));
        }
        
        return result;
      } catch (error: any) {
        console.error('Real DEX add liquidity failed:', error);
        return {
          success: false,
          error: error.message || 'Real DEX add liquidity failed'
        };
      }
    }

    // Fallback to Supabase
    const result = await poolService.addLiquidity(pool.id, amount0, amount1);
    
    if (result.success) {
      window.dispatchEvent(new CustomEvent('liquidity-added', {
        detail: { token0, token1, amount0, amount1 }
      }));
    }
    
    return {
      success: result.success,
      error: result.error,
      txHash: result.success ? '0x' + Math.random().toString(16).substr(2, 64) : undefined
    };
  }

  async removeLiquidity(
    poolId: string,
    lpAmount: string,
    chainId?: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    // Use real DEX if enabled and signer is available
    if (this.useRealDex && this.signer && chainId) {
      try {
        const result = await poolService.removeLiquidityReal(
          poolId,
          lpAmount,
          this.signer,
          chainId
        );
        
        if (result.success) {
          window.dispatchEvent(new CustomEvent('liquidity-removed', {
            detail: { poolId, lpAmount, txHash: result.txHash }
          }));
        }
        
        return result;
      } catch (error: any) {
        console.error('Real DEX remove liquidity failed:', error);
        return {
          success: false,
          error: error.message || 'Real DEX remove liquidity failed'
        };
      }
    }

    // Fallback to Supabase
    const result = await poolService.removeLiquidity(poolId, lpAmount);
    
    if (result.success) {
      window.dispatchEvent(new CustomEvent('liquidity-removed', {
        detail: { poolId, lpAmount }
      }));
    }
    
    return {
      success: result.success,
      error: result.error,
      txHash: result.success ? '0x' + Math.random().toString(16).substr(2, 64) : undefined
    };
  }

  async getUserLiquidityPositions(userAddress: string): Promise<LiquidityPosition[]> {
    const positions = await poolService.getUserLiquidityPositions(userAddress);
    
    return positions.map(position => ({
      poolId: position.pool_id,
      token0Amount: (position.amount * 0.5).toString(),
      token1Amount: (position.amount * 0.5).toString(),
      lpTokens: position.amount.toString(),
      share: (position.amount / 1000) * 100, // Mock calculation
      value: position.current_value,
      rewards: position.earned_rewards?.toString() || '0'
    }));
  }

  getSupportedTokens(): TokenInfo[] {
    return SUPPORTED_TOKENS;
  }
}

export const dexService = new DEXService();
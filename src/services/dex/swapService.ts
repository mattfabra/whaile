import { supabase } from '@/integrations/supabase/client';
import { SwapQuote } from '@/types/contracts';
import { unifiedPriceOracle } from './unifiedPriceOracle';
import { routingService, Route } from './routingService';
import { tokenMappingService } from './tokenMappingService';

export class SwapService {
  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    enableMultiHop: boolean = true
  ): Promise<SwapQuote | null> {
    try {
      console.log(`💱 [SwapService] Getting quote: ${tokenIn} → ${tokenOut}`);

      let bestRoute: Route | null = null;

      // Try direct route first (faster)
      const directRoute = await routingService.findDirectRoute(tokenIn, tokenOut, amountIn);
      
      if (directRoute) {
        console.log(`✅ [SwapService] Direct route found`);
        bestRoute = directRoute;
      } else if (enableMultiHop) {
        // Try multi-hop routing
        console.log(`🔍 [SwapService] No direct route, trying multi-hop...`);
        bestRoute = await routingService.findBestRoute(tokenIn, tokenOut, amountIn);
      }

      if (!bestRoute) {
        console.log('⚠️ [SwapService] No route found');
        return null;
      }

      const slippage = 0.5; // 0.5% default slippage
      const minimumReceived = parseFloat(bestRoute.totalAmountOut) * (1 - slippage / 100);

      // Get price source info
      const tokenInPrice = await unifiedPriceOracle.getTokenPrice(tokenIn, 1);

      return {
        amountIn,
        amountOut: bestRoute.totalAmountOut,
        priceImpact: bestRoute.totalPriceImpact,
        slippage,
        fee: bestRoute.totalFees,
        route: bestRoute.path,
        minimumReceived: minimumReceived.toString(),
        priceSource: tokenInPrice.source,
        priceConfidence: tokenInPrice.confidence,
        routeSteps: bestRoute.steps,
        routeConfidence: bestRoute.confidence
      };
    } catch (error) {
      console.error('Error getting swap quote:', error);
      return null;
    }
  }

  /**
   * Execute swap with real blockchain integration
   */
  async executeSwap(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    minimumAmountOut: string,
    signer?: any,
    chainId?: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      // If signer provided, use real blockchain
      if (signer && chainId) {
        return await this.executeSwapReal(
          tokenIn,
          tokenOut,
          amountIn,
          minimumAmountOut,
          signer,
          chainId
        );
      }

      // Fallback: Use edge function for supabase-based swap
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) {
        return { success: false, error: 'No valid session' };
      }

      const response = await supabase.functions.invoke('dex-real-swap', {
        body: {
          tokenIn,
          tokenOut,
          amountIn,
          minimumAmountOut,
          walletAddress: user.id,
          slippage: 0.5
        },
        headers: {
          Authorization: `Bearer ${session.session.access_token}`,
        }
      });

      if (response.error) {
        console.error('Swap function error:', response.error);
        return { 
          success: false, 
          error: response.error.message || 'Swap execution failed' 
        };
      }

      const result = response.data;
      return { 
        success: result.success,
        txHash: result.txHash,
        error: result.error
      };

    } catch (error: any) {
      console.error('Swap execution error:', error);
      return { 
        success: false, 
        error: error.message || 'Swap execution failed' 
      };
    }
  }

  /**
   * Execute swap using real smart contracts
   */
  private async executeSwapReal(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    minimumAmountOut: string,
    signer: any,
    chainId: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      console.log('🔄 Executing real swap:', { tokenIn, tokenOut, amountIn });

      const { whaileContractsService } = await import('@/services/contracts/whaileContracts');
      const { getContractAddresses } = await import('@/config/contractAddresses');

      // Initialize contracts service
      const provider = signer.provider;
      await whaileContractsService.initialize(provider, signer);

      // Get token addresses
      const token0Address = tokenMappingService.getTokenAddress(tokenIn, chainId);
      const token1Address = tokenMappingService.getTokenAddress(tokenOut, chainId);

      // Get router address
      const addresses = getContractAddresses(chainId);
      if (!addresses) {
        return { success: false, error: 'Network not supported' };
      }

      // Check if it's ETH/WETH swap
      const isETHIn = tokenIn.toUpperCase() === 'ETH' || tokenIn.toUpperCase() === 'WETH';

      // Approve tokens if not ETH
      if (!isETHIn) {
        console.log('✅ Approving token...');
        await this.approveToken(signer, token0Address, amountIn, addresses.WhaileRouter, chainId);
      }

      // Build swap path
      const path = [token0Address, token1Address];
      const deadline = Math.floor(Date.now() / 1000) + 1200; // 20 minutes

      // Execute swap
      console.log('🔨 Executing swap on-chain...');
      const tx = await whaileContractsService.swapExactTokensForTokens(
        amountIn,
        minimumAmountOut,
        path,
        deadline
      );

      // Wait for confirmation
      console.log('⏳ Waiting for confirmation...');
      const receipt = await tx.wait();
      console.log('✅ Swap completed:', receipt.hash);

      // Save transaction to Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('transactions').insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: tokenIn,
          to_asset: tokenOut,
          from_amount: parseFloat(amountIn),
          to_amount: parseFloat(minimumAmountOut),
          tx_hash: receipt.hash,
          status: 'confirmed',
          chain_id: chainId,
          block_number: receipt.blockNumber
        });
      }

      return {
        success: true,
        txHash: receipt.hash
      };

    } catch (error: any) {
      console.error('Real swap failed:', error);
      return {
        success: false,
        error: error.message || 'Swap execution failed'
      };
    }
  }

  /**
   * Approve token for router
   */
  private async approveToken(
    signer: any,
    tokenAddress: string,
    amount: string,
    spender: string,
    chainId: number
  ): Promise<void> {
    try {
      const { TokenService } = await import('@/services/wallet/tokenService');
      const userAddress = await signer.getAddress();

      // Check current allowance
      const allowance = await TokenService.getAllowance(
        tokenAddress,
        userAddress,
        spender,
        chainId.toString()
      );

      // If allowance is sufficient, skip approval
      if (parseFloat(allowance) >= parseFloat(amount)) {
        console.log('✅ Token already approved');
        return;
      }

      // Approve unlimited amount to save gas on future swaps
      console.log('📝 Approving token spending...');
      const approveTx = await TokenService.approveToken(
        signer,
        tokenAddress,
        spender,
        '115792089237316195423570985008687907853269984665640564039457584007913129639935', // uint256 max
        chainId.toString()
      );

      await approveTx.wait();
      console.log('✅ Token approved successfully');

    } catch (error: any) {
      console.error('Token approval failed:', error);
      throw new Error(`Token approval failed: ${error.message}`);
    }
  }

  async getSwapHistory(userId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .eq('transaction_type', 'swap')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching swap history:', error);
      return [];
    }
  }

  async getPoolAnalytics(): Promise<{
    totalValueLocked: number;
    volume24h: number;
    fees24h: number;
    totalPools: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('pools')
        .select('total_value_locked, volume_24h, fees_24h')
        .eq('pool_type', 'swap')
        .eq('is_active', true);

      if (error) throw error;

      const stats = data.reduce(
        (acc, pool) => ({
          totalValueLocked: acc.totalValueLocked + (pool.total_value_locked || 0),
          volume24h: acc.volume24h + (pool.volume_24h || 0),
          fees24h: acc.fees24h + (pool.fees_24h || 0),
          totalPools: acc.totalPools + 1
        }),
        { totalValueLocked: 0, volume24h: 0, fees24h: 0, totalPools: 0 }
      );

      return stats;
    } catch (error) {
      console.error('Error fetching pool analytics:', error);
      return { totalValueLocked: 0, volume24h: 0, fees24h: 0, totalPools: 0 };
    }
  }
}

export const swapService = new SwapService();
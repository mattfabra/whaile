import { ethers } from 'ethers';
import { SwapQuote, TokenInfo } from '@/types/contracts';
import { UniswapV2Service, UniswapV2Config } from './uniswapV2Service';
import { SUPPORTED_TOKENS } from '@/services/contracts/contractConfig';

/**
 * Real DEX Service that integrates with actual Uniswap contracts
 * This replaces the mock implementation with real on-chain swaps
 */
export class RealDexService {
  private uniswapV2Service: UniswapV2Service | null = null;
  private provider: ethers.Provider | null = null;

  /**
   * Initialize the service with a provider
   */
  initialize(provider: ethers.Provider, config: UniswapV2Config) {
    this.provider = provider;
    this.uniswapV2Service = new UniswapV2Service(provider, config);
  }

  /**
   * Check if service is initialized
   */
  private ensureInitialized() {
    if (!this.uniswapV2Service || !this.provider) {
      throw new Error('RealDexService not initialized. Call initialize() first.');
    }
  }

  /**
   * Get supported tokens
   */
  getSupportedTokens(): TokenInfo[] {
    return SUPPORTED_TOKENS;
  }

  /**
   * Find token by symbol
   */
  private findTokenBySymbol(symbol: string): TokenInfo | null {
    const token = SUPPORTED_TOKENS.find(
      t => t.symbol.toLowerCase() === symbol.toLowerCase()
    );
    return token || null;
  }

  /**
   * Get swap quote
   */
  async getSwapQuote(
    tokenInSymbol: string,
    tokenOutSymbol: string,
    amountIn: string
  ): Promise<SwapQuote | null> {
    try {
      this.ensureInitialized();

      const tokenIn = this.findTokenBySymbol(tokenInSymbol);
      const tokenOut = this.findTokenBySymbol(tokenOutSymbol);

      if (!tokenIn || !tokenOut) {
        console.error('Token not found:', { tokenInSymbol, tokenOutSymbol });
        return null;
      }

      if (!this.uniswapV2Service) {
        throw new Error('Uniswap service not initialized');
      }

      return await this.uniswapV2Service.getSwapQuote(tokenIn, tokenOut, amountIn);
    } catch (error) {
      console.error('Failed to get swap quote:', error);
      return null;
    }
  }

  /**
   * Execute swap
   */
  async executeSwap(
    signer: ethers.Signer,
    tokenInSymbol: string,
    tokenOutSymbol: string,
    amountIn: string,
    minimumAmountOut: string,
    slippage: number = 0.5
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      this.ensureInitialized();

      const tokenIn = this.findTokenBySymbol(tokenInSymbol);
      const tokenOut = this.findTokenBySymbol(tokenOutSymbol);

      if (!tokenIn || !tokenOut) {
        return {
          success: false,
          error: 'Token not found'
        };
      }

      if (!this.uniswapV2Service) {
        return {
          success: false,
          error: 'Uniswap service not initialized'
        };
      }

      return await this.uniswapV2Service.executeSwap(
        signer,
        tokenIn,
        tokenOut,
        amountIn,
        minimumAmountOut,
        slippage
      );
    } catch (error: any) {
      console.error('Swap execution failed:', error);
      return {
        success: false,
        error: error.message || 'Swap execution failed'
      };
    }
  }

  /**
   * Check if token pair exists
   */
  async pairExists(tokenASymbol: string, tokenBSymbol: string): Promise<boolean> {
    try {
      this.ensureInitialized();

      const tokenA = this.findTokenBySymbol(tokenASymbol);
      const tokenB = this.findTokenBySymbol(tokenBSymbol);

      if (!tokenA || !tokenB || !this.uniswapV2Service) {
        return false;
      }

      return await this.uniswapV2Service.pairExists(tokenA.address, tokenB.address);
    } catch (error) {
      console.error('Failed to check pair existence:', error);
      return false;
    }
  }

  /**
   * Get WETH address
   */
  async getWETHAddress(): Promise<string | null> {
    try {
      this.ensureInitialized();
      if (!this.uniswapV2Service) return null;
      return await this.uniswapV2Service.getWETHAddress();
    } catch (error) {
      console.error('Failed to get WETH address:', error);
      return null;
    }
  }

  /**
   * Verify router contract exists and is valid
   */
  async verifyRouterContract(): Promise<{ exists: boolean; error?: string }> {
    try {
      this.ensureInitialized();
      if (!this.uniswapV2Service) {
        return { exists: false, error: 'Uniswap service not initialized' };
      }
      return await this.uniswapV2Service.verifyRouterContract();
    } catch (error: any) {
      return { exists: false, error: error.message || 'Verification failed' };
    }
  }
}

// Export singleton instance
export const realDexService = new RealDexService();

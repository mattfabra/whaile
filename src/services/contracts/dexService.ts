import { LiquidityPool, SwapQuote, LiquidityPosition, TokenInfo } from "@/types/contracts";
import { getContractConfig, SUPPORTED_TOKENS } from "./contractConfig";

class DEXService {
  private config = getContractConfig();

  // Mock liquidity pools data
  private mockPools: LiquidityPool[] = [
    {
      id: "eth-usdc",
      token0: SUPPORTED_TOKENS[0], // WETH
      token1: SUPPORTED_TOKENS[1], // USDC
      reserve0: "1000.0",
      reserve1: "3400000.0",
      totalSupply: "58309.518",
      fee: 0.003,
      apy: 15.2,
      tvl: 6800000,
      volume24h: 12500000,
      myLiquidity: "0.0",
      myShare: 0
    },
    {
      id: "eth-usdt",
      token0: SUPPORTED_TOKENS[0], // WETH
      token1: SUPPORTED_TOKENS[2], // USDT
      reserve0: "800.0",
      reserve1: "2720000.0",
      totalSupply: "46647.614",
      fee: 0.003,
      apy: 12.8,
      tvl: 5440000,
      volume24h: 8900000,
      myLiquidity: "0.0",
      myShare: 0
    },
    {
      id: "usdc-usdt",
      token0: SUPPORTED_TOKENS[1], // USDC
      token1: SUPPORTED_TOKENS[2], // USDT
      reserve0: "5000000.0",
      reserve1: "5000000.0",
      totalSupply: "5000000.0",
      fee: 0.001,
      apy: 8.5,
      tvl: 10000000,
      volume24h: 25000000,
      myLiquidity: "0.0",
      myShare: 0
    }
  ];

  async getAllPools(): Promise<LiquidityPool[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return this.mockPools;
  }

  async getPool(poolId: string): Promise<LiquidityPool | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.mockPools.find(pool => pool.id === poolId) || null;
  }

  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<SwapQuote> {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const amountInNum = parseFloat(amountIn);
    const priceImpact = Math.min(amountInNum / 10000, 5); // Mock price impact calculation
    const fee = amountInNum * 0.003; // 0.3% fee
    const amountOut = (amountInNum * 3400 * (1 - priceImpact / 100) - fee).toString(); // Mock calculation
    
    return {
      amountIn,
      amountOut: amountOut,
      priceImpact: priceImpact,
      slippage: 0.5,
      fee: fee.toString(),
      route: [tokenIn, tokenOut],
      minimumReceived: (parseFloat(amountOut) * 0.995).toString()
    };
  }

  async executeSwap(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    amountOutMin: string,
    slippage: number = 0.5
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock successful transaction
    const success = Math.random() > 0.1; // 90% success rate
    
    if (success) {
      // Dispatch event for wallet update
      window.dispatchEvent(new CustomEvent('dex-swap-completed', {
        detail: { tokenIn, tokenOut, amountIn, amountOutMin }
      }));
      
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Transaction failed: Insufficient liquidity or slippage too high"
      };
    }
  }

  async addLiquidity(
    token0: string,
    token1: string,
    amount0: string,
    amount1: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const success = Math.random() > 0.05; // 95% success rate
    
    if (success) {
      // Update mock pool data
      const poolId = `${token0.toLowerCase()}-${token1.toLowerCase()}`;
      const pool = this.mockPools.find(p => p.id === poolId);
      
      if (pool) {
        pool.myLiquidity = (parseFloat(pool.myLiquidity || "0") + parseFloat(amount0)).toString();
        pool.myShare = (parseFloat(pool.myLiquidity) / parseFloat(pool.totalSupply)) * 100;
      }
      
      window.dispatchEvent(new CustomEvent('liquidity-added', {
        detail: { token0, token1, amount0, amount1 }
      }));
      
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Transaction failed: Insufficient balance or approval needed"
      };
    }
  }

  async removeLiquidity(
    poolId: string,
    lpAmount: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const success = Math.random() > 0.05; // 95% success rate
    
    if (success) {
      // Update mock pool data
      const pool = this.mockPools.find(p => p.id === poolId);
      if (pool) {
        pool.myLiquidity = Math.max(0, parseFloat(pool.myLiquidity || "0") - parseFloat(lpAmount)).toString();
        pool.myShare = (parseFloat(pool.myLiquidity) / parseFloat(pool.totalSupply)) * 100;
      }
      
      window.dispatchEvent(new CustomEvent('liquidity-removed', {
        detail: { poolId, lpAmount }
      }));
      
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Transaction failed: Insufficient LP tokens"
      };
    }
  }

  async getUserLiquidityPositions(userAddress: string): Promise<LiquidityPosition[]> {
    await new Promise(resolve => setTimeout(resolve, 600));
    
    // Return pools where user has liquidity
    return this.mockPools
      .filter(pool => parseFloat(pool.myLiquidity || "0") > 0)
      .map(pool => ({
        poolId: pool.id,
        token0Amount: (parseFloat(pool.myLiquidity || "0") * 0.5).toString(),
        token1Amount: (parseFloat(pool.myLiquidity || "0") * 0.5 * 3400).toString(),
        lpTokens: pool.myLiquidity || "0",
        share: pool.myShare || 0,
        value: parseFloat(pool.myLiquidity || "0") * 3400,
        rewards: (parseFloat(pool.myLiquidity || "0") * pool.apy / 100 / 365).toString()
      }));
  }

  getSupportedTokens(): TokenInfo[] {
    return SUPPORTED_TOKENS;
  }
}

export const dexService = new DEXService();
import { ethers } from 'ethers';
import { SwapQuote, TokenInfo } from '@/types/contracts';
import { TransactionService } from '@/services/wallet/transactionService';
import { TokenService } from '@/services/wallet/tokenService';

// Uniswap V2 Router ABI (minimal - only what we need)
const UNISWAP_V2_ROUTER_ABI = [
  'function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)',
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)',
  'function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function WETH() external pure returns (address)'
];

// ERC20 ABI (minimal)
const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)'
];

// Define router contract interface
interface IUniswapV2Router extends ethers.BaseContract {
  getAmountsOut(amountIn: bigint, path: string[]): Promise<bigint[]>;
  swapExactTokensForTokens(
    amountIn: bigint,
    amountOutMin: bigint,
    path: string[],
    to: string,
    deadline: number
  ): Promise<ethers.ContractTransactionResponse>;
  swapExactETHForTokens(
    amountOutMin: bigint,
    path: string[],
    to: string,
    deadline: number,
    overrides?: { value: bigint }
  ): Promise<ethers.ContractTransactionResponse>;
  swapExactTokensForETH(
    amountIn: bigint,
    amountOutMin: bigint,
    path: string[],
    to: string,
    deadline: number
  ): Promise<ethers.ContractTransactionResponse>;
  WETH(): Promise<string>;
}

export interface UniswapV2Config {
  routerAddress: string;
  factoryAddress: string;
  wethAddress?: string;
}

export class UniswapV2Service {
  private provider: ethers.Provider;
  private config: UniswapV2Config;
  private routerContract: IUniswapV2Router;

  constructor(provider: ethers.Provider, config: UniswapV2Config) {
    this.provider = provider;
    this.config = config;
    this.routerContract = new ethers.Contract(
      config.routerAddress,
      UNISWAP_V2_ROUTER_ABI,
      provider
    ) as unknown as IUniswapV2Router;
  }

  /**
   * Get WETH address from router
   */
  async getWETHAddress(): Promise<string> {
    if (this.config.wethAddress) {
      return this.config.wethAddress;
    }
    try {
      return await this.routerContract.WETH();
    } catch (error) {
      console.error('Failed to get WETH address:', error);
      // Fallback to known WETH addresses
      const network = await this.provider.getNetwork();
      if (network.chainId === BigInt(1)) {
        return '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'; // Mainnet WETH
      }
      throw new Error('WETH address not available');
    }
  }

  /**
   * Check if token is WETH
   */
  async isWETH(tokenAddress: string): Promise<boolean> {
    const wethAddress = await this.getWETHAddress();
    return tokenAddress.toLowerCase() === wethAddress.toLowerCase();
  }

  /**
   * Get swap quote from Uniswap V2
   */
  async getSwapQuote(
    tokenIn: TokenInfo,
    tokenOut: TokenInfo,
    amountIn: string
  ): Promise<SwapQuote> {
    try {
      // First check if pair exists
      const exists = await this.pairExists(tokenIn.address, tokenOut.address);
      if (!exists) {
        throw new Error(`No liquidity pair exists for ${tokenIn.symbol}/${tokenOut.symbol}`);
      }

      // Convert amount to wei
      const amountInWei = ethers.parseUnits(amountIn, tokenIn.decimals);
      
      // Build path
      const path = [tokenIn.address, tokenOut.address];
      
      // Get amounts out
      const amounts = await this.routerContract.getAmountsOut(amountInWei, path);
      const amountOutWei = amounts[amounts.length - 1];
      const amountOut = ethers.formatUnits(amountOutWei, tokenOut.decimals);

      // Calculate price impact (simplified)
      const priceImpact = this.calculatePriceImpact(
        parseFloat(amountIn),
        parseFloat(amountOut)
      );

      // Calculate fee (0.3% for Uniswap V2)
      const feeAmount = parseFloat(amountIn) * 0.003;
      
      // Calculate minimum received with slippage
      const slippage = 0.5; // 0.5% default
      const minimumReceived = (parseFloat(amountOut) * (1 - slippage / 100)).toString();

      return {
        amountIn,
        amountOut,
        priceImpact,
        slippage,
        fee: feeAmount.toString(),
        route: [tokenIn.symbol, tokenOut.symbol],
        minimumReceived
      };
    } catch (error: any) {
      console.error('Failed to get swap quote:', error);
      if (error.message?.includes('INSUFFICIENT_LIQUIDITY')) {
        throw new Error(`Insufficient liquidity for ${tokenIn.symbol}/${tokenOut.symbol}`);
      }
      throw new Error(error.message || 'Failed to get swap quote from Uniswap V2');
    }
  }

  /**
   * Execute swap on Uniswap V2
   */
  async executeSwap(
    signer: ethers.Signer,
    tokenIn: TokenInfo,
    tokenOut: TokenInfo,
    amountIn: string,
    minimumAmountOut: string,
    slippage: number = 0.5,
    deadline?: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const signerAddress = await signer.getAddress();
      const amountInWei = ethers.parseUnits(amountIn, tokenIn.decimals);
      const amountOutMinWei = ethers.parseUnits(minimumAmountOut, tokenOut.decimals);
      
      // Set deadline - dynamic based on network speed
      const network = await this.provider.getNetwork();
      const deadlineMinutes = Number(network.chainId) === 1 ? 20 : 10; // 20min for mainnet, 10min for others
      const txDeadline = deadline || Math.floor(Date.now() / 1000) + (deadlineMinutes * 60);
      
      const path = [tokenIn.address, tokenOut.address];
      const routerWithSigner = this.routerContract.connect(signer) as unknown as IUniswapV2Router;

      // Check if we're swapping from/to ETH
      const wethAddress = await this.getWETHAddress();
      const isFromETH = tokenIn.address.toLowerCase() === wethAddress.toLowerCase();
      const isToETH = tokenOut.address.toLowerCase() === wethAddress.toLowerCase();

      let tx: ethers.ContractTransactionResponse;

      if (isFromETH) {
        // Swap ETH for tokens
        tx = await routerWithSigner.swapExactETHForTokens(
          amountOutMinWei,
          path,
          signerAddress,
          txDeadline,
          { value: amountInWei }
        );
      } else if (isToETH) {
        // Approve tokens first with limited approval
        await this.approveToken(signer, tokenIn.address, amountInWei, true);
        
        // Swap tokens for ETH
        tx = await routerWithSigner.swapExactTokensForETH(
          amountInWei,
          amountOutMinWei,
          path,
          signerAddress,
          txDeadline
        );
      } else {
        // Approve tokens first with limited approval
        await this.approveToken(signer, tokenIn.address, amountInWei, true);
        
        // Swap tokens for tokens
        tx = await routerWithSigner.swapExactTokensForTokens(
          amountInWei,
          amountOutMinWei,
          path,
          signerAddress,
          txDeadline
        );
      }

      console.log('✅ Swap transaction sent:', tx.hash);
      const receipt = await tx.wait();
      
      if (receipt?.status !== 1) {
        throw new Error('Swap transaction reverted');
      }
      
      console.log('✅ Swap confirmed in block:', receipt?.blockNumber);
      
      return {
        success: receipt?.status === 1,
        txHash: receipt?.hash
      };
    } catch (error: any) {
      console.error('❌ Swap execution failed:', error);
      
      let errorMessage = 'Swap execution failed';
      if (error.message?.includes('insufficient allowance')) {
        errorMessage = 'Aprovação de token insuficiente';
      } else if (error.message?.includes('insufficient balance')) {
        errorMessage = 'Saldo insuficiente';
      } else if (error.message?.includes('INSUFFICIENT_OUTPUT_AMOUNT')) {
        errorMessage = 'Slippage muito alto. Aumente a tolerância.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Approve token spending
   */
  private async approveToken(
    signer: ethers.Signer,
    tokenAddress: string,
    amount: bigint,
    limitedApproval: boolean = false
  ): Promise<void> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      const signerAddress = await signer.getAddress();
      
      // Check current allowance
      const currentAllowance = await tokenContract.allowance(
        signerAddress,
        this.config.routerAddress
      );

      // Only approve if needed
      if (currentAllowance < amount) {
        const approvalAmount = limitedApproval 
          ? (amount * BigInt(110)) / BigInt(100) // Approve 10% more than needed
          : ethers.MaxUint256; // Approve maximum for convenience
        
        console.log(`Approving ${limitedApproval ? 'limited' : 'unlimited'} token spending...`);
        const approveTx = await tokenContract.approve(
          this.config.routerAddress,
          approvalAmount
        );
        const receipt = await approveTx.wait();
        
        if (receipt?.status !== 1) {
          throw new Error('Token approval transaction failed');
        }
        console.log('✅ Token approval confirmed');
      }
    } catch (error: any) {
      console.error('Token approval failed:', error);
      throw new Error(error.message || 'Failed to approve token spending');
    }
  }

  /**
   * Calculate price impact (simplified)
   */
  private calculatePriceImpact(amountIn: number, amountOut: number): number {
    // This is a simplified calculation
    // In reality, you'd need to know the reserves of the pool
    const expectedRate = 1; // Assuming 1:1 for simplicity
    const actualRate = amountOut / amountIn;
    const impact = Math.abs((1 - actualRate / expectedRate) * 100);
    return Math.min(impact, 100); // Cap at 100%
  }

  /**
   * Get token info from contract
   */
  async getTokenInfo(tokenAddress: string): Promise<Partial<TokenInfo>> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
      const decimals = await tokenContract.decimals();
      
      return {
        address: tokenAddress,
        decimals: Number(decimals)
      };
    } catch (error) {
      console.error('Failed to get token info:', error);
      throw new Error('Failed to get token information');
    }
  }

  /**
   * Check if pair exists (by trying to get a quote)
   */
  async pairExists(tokenA: string, tokenB: string): Promise<boolean> {
    try {
      const path = [tokenA, tokenB];
      const testAmount = ethers.parseUnits('1', 18);
      await this.routerContract.getAmountsOut(testAmount, path);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Verify if a contract exists at the given address
   */
  async verifyContractExists(address: string): Promise<boolean> {
    try {
      const code = await this.provider.getCode(address);
      return code !== '0x' && code !== '0x0';
    } catch (error) {
      console.error('Failed to verify contract existence:', error);
      return false;
    }
  }

  /**
   * Verify router contract is deployed and accessible
   */
  async verifyRouterContract(): Promise<{ exists: boolean; error?: string }> {
    try {
      // Check if contract exists
      const exists = await this.verifyContractExists(this.config.routerAddress);
      if (!exists) {
        return {
          exists: false,
          error: `Router contract not found at ${this.config.routerAddress}`
        };
      }

      // Try to call WETH() to verify it's a valid router
      try {
        await this.routerContract.WETH();
        return { exists: true };
      } catch (error: any) {
        return {
          exists: false,
          error: `Contract exists but is not a valid Uniswap V2 router: ${error.message}`
        };
      }
    } catch (error: any) {
      return {
        exists: false,
        error: `Failed to verify router contract: ${error.message}`
      };
    }
  }
}

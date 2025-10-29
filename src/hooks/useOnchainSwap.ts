import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';

// Simplified DEX Router ABI (Uniswap V2 compatible)
const DEX_ROUTER_ABI = [
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function swapTokensForExactTokens(uint amountOut, uint amountInMax, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  'function getAmountsOut(uint amountIn, address[] calldata path) external view returns (uint[] memory amounts)',
  'function getAmountsIn(uint amountOut, address[] calldata path) external view returns (uint[] memory amounts)',
  'function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB, uint liquidity)',
  'function removeLiquidity(address tokenA, address tokenB, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB)'
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)'
];

export interface SwapQuote {
  amountOut: string;
  priceImpact: number;
  route: string[];
  minimumReceived: string;
  fee: string;
  gasEstimate?: string;
}

export interface SwapParams {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  slippage: number;
  recipient?: string;
}

export const useOnchainSwap = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider, chainId } = useNetwork();
  const { toast } = useToast();
  
  const [isQuoting, setIsQuoting] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [lastQuote, setLastQuote] = useState<SwapQuote | null>(null);

  // Get router address based on network
  const getRouterAddress = useCallback(() => {
    const contracts = CONTRACT_ADDRESSES[chainId];
    return contracts?.WhaileRouter || '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D';
  }, [chainId]);

  // Get token decimals
  const getTokenDecimals = useCallback(async (tokenAddress: string): Promise<number> => {
    if (!provider) return 18;
    
    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      return await tokenContract.decimals();
    } catch (error) {
      console.error('Error getting decimals:', error);
      return 18;
    }
  }, [provider]);

  // Get swap quote
  const getQuote = useCallback(async (
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    slippage: number = 0.5
  ): Promise<SwapQuote | null> => {
    if (!provider || !amountIn || parseFloat(amountIn) <= 0) return null;

    setIsQuoting(true);
    try {
      const routerAddress = getRouterAddress();
      const router = new ethers.Contract(routerAddress, DEX_ROUTER_ABI, provider);

      // Get decimals
      const decimalsIn = await getTokenDecimals(tokenIn);
      const amountInWei = ethers.parseUnits(amountIn, decimalsIn);

      // Get quote from router
      const path = [tokenIn, tokenOut];
      const amounts = await router.getAmountsOut(amountInWei, path);
      
      const decimalsOut = await getTokenDecimals(tokenOut);
      const amountOut = ethers.formatUnits(amounts[1], decimalsOut);
      
      // Calculate price impact (simplified)
      const priceImpact = parseFloat(amountIn) > 10000 ? 2.5 : 
                         parseFloat(amountIn) > 1000 ? 1.0 : 0.3;
      
      // Calculate minimum received with slippage
      const slippageMultiplier = 1 - (slippage / 100);
      const minimumReceived = (parseFloat(amountOut) * slippageMultiplier).toFixed(6);
      
      // Estimate fee (0.3% typical Uniswap fee)
      const fee = (parseFloat(amountIn) * 0.003).toFixed(6);

      const quote: SwapQuote = {
        amountOut,
        priceImpact,
        route: path,
        minimumReceived,
        fee
      };

      setLastQuote(quote);
      return quote;
    } catch (error: any) {
      console.error('Error getting quote:', error);
      toast({
        title: 'Quote Error',
        description: error.message || 'Failed to get swap quote',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsQuoting(false);
    }
  }, [provider, getRouterAddress, getTokenDecimals, toast]);

  // Check and approve token
  const checkAndApprove = useCallback(async (
    tokenAddress: string,
    amount: string
  ): Promise<boolean> => {
    if (!signer || !address) return false;

    try {
      const routerAddress = getRouterAddress();
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);

      // Check current allowance
      const allowance = await tokenContract.allowance(address, routerAddress);
      const decimals = await tokenContract.decimals();
      const amountWei = ethers.parseUnits(amount, decimals);

      if (allowance < amountWei) {
        toast({
          title: 'Approval Required',
          description: 'Approving token spending...',
        });

        const approveTx = await tokenContract.approve(routerAddress, ethers.MaxUint256);
        await approveTx.wait();

        toast({
          title: 'Approved',
          description: 'Token approved for swapping',
        });
      }

      return true;
    } catch (error: any) {
      console.error('Approval error:', error);
      toast({
        title: 'Approval Failed',
        description: error.message || 'Failed to approve token',
        variant: 'destructive',
      });
      return false;
    }
  }, [signer, address, getRouterAddress, toast]);

  // Execute swap
  const executeSwap = useCallback(async (params: SwapParams): Promise<boolean> => {
    if (!signer || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet',
        variant: 'destructive',
      });
      return false;
    }

    setIsSwapping(true);
    try {
      // Step 1: Approve token
      const approved = await checkAndApprove(params.tokenIn, params.amountIn);
      if (!approved) {
        setIsSwapping(false);
        return false;
      }

      // Step 2: Get fresh quote
      const quote = await getQuote(
        params.tokenIn,
        params.tokenOut,
        params.amountIn,
        params.slippage
      );

      if (!quote) {
        throw new Error('Failed to get swap quote');
      }

      // Step 3: Execute swap
      const routerAddress = getRouterAddress();
      const router = new ethers.Contract(routerAddress, DEX_ROUTER_ABI, signer);

      const decimalsIn = await getTokenDecimals(params.tokenIn);
      const decimalsOut = await getTokenDecimals(params.tokenOut);
      
      const amountInWei = ethers.parseUnits(params.amountIn, decimalsIn);
      const amountOutMinWei = ethers.parseUnits(quote.minimumReceived, decimalsOut);
      
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes
      const recipient = params.recipient || address;

      toast({
        title: 'Swap Initiated',
        description: 'Confirm transaction in your wallet...',
      });

      const tx = await router.swapExactTokensForTokens(
        amountInWei,
        amountOutMinWei,
        quote.route,
        recipient,
        deadline
      );

      toast({
        title: 'Transaction Submitted',
        description: 'Waiting for confirmation...',
      });

      const receipt = await tx.wait();

      toast({
        title: '✅ Swap Complete',
        description: `Swapped ${params.amountIn} tokens successfully`,
      });

      return true;
    } catch (error: any) {
      console.error('Swap error:', error);
      
      let errorMessage = 'Swap failed';
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction rejected by user';
      } else if (error.message?.includes('insufficient')) {
        errorMessage = 'Insufficient balance or liquidity';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Swap Failed',
        description: errorMessage,
        variant: 'destructive',
      });

      return false;
    } finally {
      setIsSwapping(false);
    }
  }, [signer, address, checkAndApprove, getQuote, getRouterAddress, getTokenDecimals, toast]);

  return {
    getQuote,
    executeSwap,
    isQuoting,
    isSwapping,
    lastQuote,
  };
};

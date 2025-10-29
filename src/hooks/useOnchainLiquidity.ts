import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';

const DEX_ROUTER_ABI = [
  'function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB, uint liquidity)',
  'function removeLiquidity(address tokenA, address tokenB, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB)'
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)'
];

const PAIR_ABI = [
  'function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function totalSupply() external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)'
];

export interface LiquidityPosition {
  tokenA: string;
  tokenB: string;
  amountA: string;
  amountB: string;
  lpTokens: string;
  shareOfPool: number;
  valueUSD: number;
}

export interface AddLiquidityParams {
  tokenA: string;
  tokenB: string;
  amountA: string;
  amountB: string;
  slippage: number;
}

export interface RemoveLiquidityParams {
  tokenA: string;
  tokenB: string;
  lpTokenAmount: string;
  slippage: number;
}

export const useOnchainLiquidity = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider, chainId } = useNetwork();
  const { toast } = useToast();
  
  const [isAdding, setIsAdding] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isLoadingPositions, setIsLoadingPositions] = useState(false);

  const getRouterAddress = useCallback(() => {
    const contracts = CONTRACT_ADDRESSES[chainId];
    return contracts?.WhaileRouter || '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D';
  }, [chainId]);

  // Get pool info
  const getPoolInfo = useCallback(async (
    tokenA: string,
    tokenB: string
  ): Promise<{ reserveA: string; reserveB: string; totalSupply: string } | null> => {
    if (!provider) return null;

    try {
      // In production, get actual pair address from factory
      // For now, return mock data since we don't have pair addresses yet
      return {
        reserveA: '100000',
        reserveB: '100000',
        totalSupply: '100000'
      };
      
      /* When contracts are deployed:
      const contracts = CONTRACT_ADDRESSES[chainId];
      const pairAddress = '0x...'; // Get from factory
      const pairContract = new ethers.Contract(pairAddress, PAIR_ABI, provider);

      const [reserve0, reserve1] = await pairContract.getReserves();
      const totalSupply = await pairContract.totalSupply();
      return {
        reserveA: ethers.formatEther(reserve0),
        reserveB: ethers.formatEther(reserve1),
        totalSupply: ethers.formatEther(totalSupply)
      };
      */
    } catch (error) {
      console.error('Error getting pool info:', error);
      return null;
    }
  }, [provider]);

  // Add liquidity
  const addLiquidity = useCallback(async (params: AddLiquidityParams): Promise<boolean> => {
    if (!signer || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet',
        variant: 'destructive',
      });
      return false;
    }

    setIsAdding(true);
    try {
      const routerAddress = getRouterAddress();
      const router = new ethers.Contract(routerAddress, DEX_ROUTER_ABI, signer);

      // Approve both tokens
      const tokenAContract = new ethers.Contract(params.tokenA, ERC20_ABI, signer);
      const tokenBContract = new ethers.Contract(params.tokenB, ERC20_ABI, signer);

      toast({
        title: 'Approving Tokens',
        description: 'Approving token A...',
      });

      const decimalsA = await tokenAContract.decimals();
      const decimalsB = await tokenBContract.decimals();

      const amountAWei = ethers.parseUnits(params.amountA, decimalsA);
      const amountBWei = ethers.parseUnits(params.amountB, decimalsB);

      // Approve token A
      const approveATx = await tokenAContract.approve(routerAddress, ethers.MaxUint256);
      await approveATx.wait();

      toast({
        title: 'Approving Tokens',
        description: 'Approving token B...',
      });

      // Approve token B
      const approveBTx = await tokenBContract.approve(routerAddress, ethers.MaxUint256);
      await approveBTx.wait();

      // Calculate minimum amounts with slippage
      const slippageMultiplier = 1 - (params.slippage / 100);
      const amountAMin = ethers.parseUnits(
        (parseFloat(params.amountA) * slippageMultiplier).toFixed(decimalsA),
        decimalsA
      );
      const amountBMin = ethers.parseUnits(
        (parseFloat(params.amountB) * slippageMultiplier).toFixed(decimalsB),
        decimalsB
      );

      const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

      toast({
        title: 'Adding Liquidity',
        description: 'Confirm transaction in your wallet...',
      });

      const tx = await router.addLiquidity(
        params.tokenA,
        params.tokenB,
        amountAWei,
        amountBWei,
        amountAMin,
        amountBMin,
        address,
        deadline
      );

      toast({
        title: 'Transaction Submitted',
        description: 'Waiting for confirmation...',
      });

      const receipt = await tx.wait();

      toast({
        title: '✅ Liquidity Added',
        description: 'Successfully added liquidity to the pool',
      });

      return true;
    } catch (error: any) {
      console.error('Add liquidity error:', error);
      
      let errorMessage = 'Failed to add liquidity';
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction rejected by user';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Failed',
        description: errorMessage,
        variant: 'destructive',
      });

      return false;
    } finally {
      setIsAdding(false);
    }
  }, [signer, address, getRouterAddress, toast]);

  // Remove liquidity
  const removeLiquidity = useCallback(async (params: RemoveLiquidityParams): Promise<boolean> => {
    if (!signer || !address) {
      toast({
        title: 'Wallet Not Connected',
        description: 'Please connect your wallet',
        variant: 'destructive',
      });
      return false;
    }

    setIsRemoving(true);
    try {
      const routerAddress = getRouterAddress();
      const router = new ethers.Contract(routerAddress, DEX_ROUTER_ABI, signer);

      // Get pool info for minimum amounts
      const poolInfo = await getPoolInfo(params.tokenA, params.tokenB);
      if (!poolInfo) {
        throw new Error('Failed to get pool information');
      }

      const slippageMultiplier = 1 - (params.slippage / 100);
      
      // Calculate minimum amounts (simplified)
      const share = parseFloat(params.lpTokenAmount) / parseFloat(poolInfo.totalSupply);
      const amountAMin = ethers.parseEther(
        (parseFloat(poolInfo.reserveA) * share * slippageMultiplier).toFixed(18)
      );
      const amountBMin = ethers.parseEther(
        (parseFloat(poolInfo.reserveB) * share * slippageMultiplier).toFixed(18)
      );

      const liquidityWei = ethers.parseEther(params.lpTokenAmount);
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20;

      toast({
        title: 'Removing Liquidity',
        description: 'Confirm transaction in your wallet...',
      });

      const tx = await router.removeLiquidity(
        params.tokenA,
        params.tokenB,
        liquidityWei,
        amountAMin,
        amountBMin,
        address,
        deadline
      );

      toast({
        title: 'Transaction Submitted',
        description: 'Waiting for confirmation...',
      });

      await tx.wait();

      toast({
        title: '✅ Liquidity Removed',
        description: 'Successfully removed liquidity from the pool',
      });

      return true;
    } catch (error: any) {
      console.error('Remove liquidity error:', error);
      
      toast({
        title: 'Failed',
        description: error.message || 'Failed to remove liquidity',
        variant: 'destructive',
      });

      return false;
    } finally {
      setIsRemoving(false);
    }
  }, [signer, address, getRouterAddress, getPoolInfo, toast]);

  // Get user positions (mock for now)
  const getUserPositions = useCallback(async (): Promise<LiquidityPosition[]> => {
    if (!address) return [];

    setIsLoadingPositions(true);
    try {
      // In production, query all pair contracts for user's LP token balance
      // For now, return mock data
      return [];
    } catch (error) {
      console.error('Error loading positions:', error);
      return [];
    } finally {
      setIsLoadingPositions(false);
    }
  }, [address]);

  return {
    addLiquidity,
    removeLiquidity,
    getUserPositions,
    getPoolInfo,
    isAdding,
    isRemoving,
    isLoadingPositions,
  };
};

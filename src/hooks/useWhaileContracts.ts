import { useEffect, useState } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { whaileContractsService } from '@/services/contracts/whaileContracts';
import { isContractDeployed } from '@/config/contractAddresses';
import { ethers } from 'ethers';

/**
 * Hook to interact with Whaile smart contracts
 * Provides access to WhaileToken, WhaileRouter, and LiquidityMining contracts
 */
export const useWhaileContracts = () => {
  const { signer, isConnected, address } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeContracts = async () => {
      try {
        setError(null);
        
        // Check if contracts are deployed on current network
        const deployed = isContractDeployed(currentNetwork.chainId);
        setIsSupported(deployed);
        
        if (!deployed) {
          setIsInitialized(false);
          setError(`Whaile contracts not deployed on ${currentNetwork.displayName}`);
          return;
        }

        // Get provider
        const provider = signer?.provider || new ethers.JsonRpcProvider(currentNetwork.rpcUrls[0]);
        
        // Initialize service
        await whaileContractsService.initialize(provider, signer || undefined);
        
        setIsInitialized(true);
        console.log(`✅ Whaile contracts initialized on ${currentNetwork.displayName}`);
      } catch (err: any) {
        console.error('Failed to initialize Whaile contracts:', err);
        setError(err.message || 'Failed to initialize contracts');
        setIsInitialized(false);
      }
    };

    initializeContracts();
  }, [currentNetwork, signer]);

  // Token operations
  const getTokenBalance = async (userAddress?: string): Promise<string> => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const addr = userAddress || address;
    if (!addr) throw new Error('No address provided');
    return await whaileContractsService.getTokenBalance(addr);
  };

  const getVotingPower = async (userAddress?: string): Promise<string> => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const addr = userAddress || address;
    if (!addr) throw new Error('No address provided');
    return await whaileContractsService.getVotingPower(addr);
  };

  const delegateVotes = async (delegatee: string) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.delegate(delegatee);
  };

  const approveToken = async (spender: string, amount: string) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.approveToken(spender, amount);
  };

  // Swap operations
  const getSwapQuote = async (amountIn: string, tokenInAddress: string, tokenOutAddress: string) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const path = [tokenInAddress, tokenOutAddress];
    return await whaileContractsService.getSwapQuote(amountIn, path);
  };

  const executeSwap = async (
    amountIn: string,
    amountOutMin: string,
    tokenInAddress: string,
    tokenOutAddress: string
  ) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    const path = [tokenInAddress, tokenOutAddress];
    return await whaileContractsService.swapExactTokensForTokens(amountIn, amountOutMin, path);
  };

  // Liquidity operations
  const addLiquidity = async (
    tokenA: string,
    tokenB: string,
    amountA: string,
    amountB: string,
    slippage?: number
  ) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.addLiquidity(tokenA, tokenB, amountA, amountB, slippage);
  };

  const removeLiquidity = async (
    tokenA: string,
    tokenB: string,
    liquidity: string,
    slippage?: number
  ) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.removeLiquidity(tokenA, tokenB, liquidity, slippage);
  };

  const getReserves = async (tokenA: string, tokenB: string) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    return await whaileContractsService.getReserves(tokenA, tokenB);
  };

  const getLPBalance = async (tokenA: string, tokenB: string, userAddress?: string) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const addr = userAddress || address;
    if (!addr) throw new Error('No address provided');
    return await whaileContractsService.getLPBalance(tokenA, tokenB, addr);
  };

  // Staking operations
  const getPoolInfo = async (poolId: number) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    return await whaileContractsService.getPoolInfo(poolId);
  };

  const getUserStakingInfo = async (poolId: number, userAddress?: string) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const addr = userAddress || address;
    if (!addr) throw new Error('No address provided');
    return await whaileContractsService.getUserStakingInfo(poolId, addr);
  };

  const getPendingRewards = async (poolId: number, userAddress?: string) => {
    if (!isInitialized) throw new Error('Contracts not initialized');
    const addr = userAddress || address;
    if (!addr) throw new Error('No address provided');
    return await whaileContractsService.getPendingRewards(poolId, addr);
  };

  const stakeTokens = async (poolId: number, amount: string) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.stakeLPTokens(poolId, amount);
  };

  const unstakeTokens = async (poolId: number, amount: string) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.unstakeLPTokens(poolId, amount);
  };

  const claimRewards = async (poolId: number) => {
    if (!isInitialized || !isConnected) throw new Error('Not connected');
    return await whaileContractsService.claimRewards(poolId);
  };

  return {
    // Status
    isInitialized,
    isSupported,
    isConnected,
    error,
    
    // Token operations
    getTokenBalance,
    getVotingPower,
    delegateVotes,
    approveToken,
    
    // Swap operations
    getSwapQuote,
    executeSwap,
    
    // Liquidity operations
    addLiquidity,
    removeLiquidity,
    getReserves,
    getLPBalance,
    
    // Staking operations
    getPoolInfo,
    getUserStakingInfo,
    getPendingRewards,
    stakeTokens,
    unstakeTokens,
    claimRewards,
    
    // Service access
    service: whaileContractsService
  };
};

import { useState, useCallback, useEffect } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';

const LIQUIDITY_MINING_ABI = [
  'function stake(uint256 poolId, uint256 amount) external',
  'function withdraw(uint256 poolId, uint256 amount) external',
  'function harvest(uint256 poolId) external',
  'function pendingRewards(uint256 poolId, address user) external view returns (uint256)',
  'function userInfo(uint256 poolId, address user) external view returns (uint256 amount, uint256 rewardDebt)',
  'function poolInfo(uint256 poolId) external view returns (address lpToken, uint256 allocPoint, uint256 lastRewardBlock, uint256 accRewardPerShare)',
  'function totalAllocPoint() external view returns (uint256)',
  'function rewardPerBlock() external view returns (uint256)'
];

export interface FarmingPool {
  id: number;
  name: string;
  lpToken: string;
  tokenA: string;
  tokenB: string;
  apy: number;
  tvl: number;
  userStaked: string;
  pendingRewards: string;
  allocPoint: number;
}

export const useYieldFarming = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider, chainId } = useNetwork();
  const { toast } = useToast();

  const [pools, setPools] = useState<FarmingPool[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStaking, setIsStaking] = useState(false);
  const [isHarvesting, setIsHarvesting] = useState(false);

  const getMiningContract = useCallback(() => {
    const contracts = CONTRACT_ADDRESSES[chainId];
    const contractAddress = contracts?.LiquidityMining;
    if (!contractAddress || !signer) return null;
    return new ethers.Contract(contractAddress, LIQUIDITY_MINING_ABI, signer);
  }, [chainId, signer]);

  const [contractDeployed, setContractDeployed] = useState(false);

  // Check if mining contract has pools configured
  const checkContractStatus = useCallback(async () => {
    if (!provider || !chainId) return;

    try {
      const contracts = CONTRACT_ADDRESSES[chainId];
      const miningAddress = contracts?.LiquidityMining;
      
      if (miningAddress) {
        const code = await provider.getCode(miningAddress);
        setContractDeployed(code !== '0x');
      } else {
        setContractDeployed(false);
      }
    } catch (error) {
      console.error('Error checking mining contract:', error);
      setContractDeployed(false);
    }
  }, [provider, chainId]);

  // Load pools from on-chain contract
  const loadPools = useCallback(async () => {
    if (!address || !provider) return;

    setIsLoading(true);
    try {
      const contract = getMiningContract();
      
      if (contract && contractDeployed) {
        try {
          // Try to get pool count from contract
          // Note: This requires poolLength() function in contract
          const poolCount = await contract.totalAllocPoint().catch(() => 0);
          
          if (poolCount > 0) {
            // Load actual pools from contract
            const loadedPools: FarmingPool[] = [];
            
            // For now, we check if pools exist by checking totalAllocPoint
            // When pools are added to the contract, we'll iterate and load them
            
            setPools(loadedPools);
          } else {
            // No pools configured yet
            setPools([]);
          }
        } catch (contractError) {
          console.log('No pools configured in LiquidityMining contract');
          setPools([]);
        }
      } else {
        // Contract not deployed or not accessible
        setPools([]);
      }
    } catch (error) {
      console.error('Error loading pools:', error);
      setPools([]);
    } finally {
      setIsLoading(false);
    }
  }, [address, provider, getMiningContract, contractDeployed]);

  // Stake LP tokens
  const stake = useCallback(async (poolId: number, amount: string): Promise<boolean> => {
    const contract = getMiningContract();
    if (!contract || !address) {
      toast({
        title: 'Wallet Not Connected',
        variant: 'destructive',
      });
      return false;
    }

    setIsStaking(true);
    try {
      const amountWei = ethers.parseEther(amount);
      
      toast({
        title: 'Staking LP Tokens',
        description: 'Confirm transaction...',
      });

      const tx = await contract.stake(poolId, amountWei);
      await tx.wait();

      toast({
        title: '✅ Staked Successfully',
        description: `Staked ${amount} LP tokens`,
      });

      await loadPools();
      return true;
    } catch (error: any) {
      toast({
        title: 'Stake Failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsStaking(false);
    }
  }, [getMiningContract, address, toast, loadPools]);

  // Harvest rewards
  const harvest = useCallback(async (poolId: number): Promise<boolean> => {
    const contract = getMiningContract();
    if (!contract) return false;

    setIsHarvesting(true);
    try {
      const tx = await contract.harvest(poolId);
      await tx.wait();

      toast({
        title: '✅ Rewards Harvested',
        description: 'Successfully claimed your rewards',
      });

      await loadPools();
      return true;
    } catch (error: any) {
      toast({
        title: 'Harvest Failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsHarvesting(false);
    }
  }, [getMiningContract, toast, loadPools]);

  useEffect(() => {
    checkContractStatus();
  }, [checkContractStatus]);

  useEffect(() => {
    loadPools();
    const interval = setInterval(loadPools, 30000);
    return () => clearInterval(interval);
  }, [loadPools]);

  return {
    pools,
    isLoading,
    isStaking,
    isHarvesting,
    contractDeployed,
    stake,
    harvest,
    refreshPools: loadPools,
  };
};

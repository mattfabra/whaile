
import { ethers } from 'ethers';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import {
  InsuranceContribution,
  InsurancePolicy,
  InsuranceClaim,
  InsurancePool
} from '@/services/crypto/types';
import { getCombinedABI } from './contracts';

// Mock pools for UI demonstration
const MOCK_POOLS: InsurancePool[] = [
  {
    id: 'pool-1',
    name: 'DeFi Coverage Pool',
    totalValue: 1250000,
    activeContributors: 125,
    claimsPaid: 17,
    averageAPY: 8.5,
    riskScore: 3,
    coverageRatio: 275,
    tokenAddress: '0x123...456',
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
  },
  {
    id: 'pool-2',
    name: 'Exchange Insolvency Protection',
    totalValue: 2500000,
    activeContributors: 310,
    claimsPaid: 5,
    averageAPY: 6.2,
    riskScore: 2,
    coverageRatio: 450,
    tokenAddress: '0x789...012',
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(), // 120 days ago
  },
  {
    id: 'pool-3',
    name: 'Private Key Loss Coverage',
    totalValue: 750000,
    activeContributors: 48,
    claimsPaid: 12,
    averageAPY: 12.7,
    riskScore: 7,
    coverageRatio: 150,
    tokenAddress: '0x345...678',
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days ago
  }
];

// Contract addresses
const CONTRACT_ADDRESSES = {
  p2pInsurancePool: '0x123456789abcdef123456789abcdef123456789a',
  insuranceOracle: '0xabcdef123456789abcdef123456789abcdef1234'
};

export function useP2PInsurance() {
  const { provider, signer, isConnected, account } = useWalletConnection();
  
  // Get all insurance pools
  const getPools = async (): Promise<InsurancePool[]> => {
    // In a real implementation, you would fetch pools from the blockchain
    return MOCK_POOLS;
  };
  
  // Get a specific pool by ID
  const getPoolById = async (poolId: string): Promise<InsurancePool | null> => {
    const pools = await getPools();
    return pools.find(pool => pool.id === poolId) || null;
  };
  
  // Initialize contract instances
  const getP2PInsuranceContract = () => {
    if (!provider || !signer) {
      console.error('Provider or signer not available');
      return null;
    }
    
    const abis = getCombinedABI();
    const poolAbi = abis.find(abi => abi.name === 'P2PInsurancePool')?.abi || [];
    
    try {
      // Create contract instance with proper ethers v6 types
      return new ethers.Contract(
        CONTRACT_ADDRESSES.p2pInsurancePool,
        poolAbi,
        signer
      );
    } catch (error) {
      console.error('Error initializing P2P Insurance contract:', error);
      return null;
    }
  };
  
  const getInsuranceOracleContract = () => {
    if (!provider || !signer) {
      console.error('Provider or signer not available');
      return null;
    }
    
    const abis = getCombinedABI();
    const oracleAbi = abis.find(abi => abi.name === 'InsuranceClaimOracle')?.abi || [];
    
    try {
      // Create contract instance with proper ethers v6 types
      return new ethers.Contract(
        CONTRACT_ADDRESSES.insuranceOracle,
        oracleAbi,
        signer
      );
    } catch (error) {
      console.error('Error initializing Insurance Oracle contract:', error);
      return null;
    }
  };
  
  // Contribuir para um pool de seguro
  const contributeToPool = async (
    poolId: string, 
    amount: number, 
    tokenSymbol: string
  ): Promise<InsuranceContribution | null> => {
    console.log(`Contributing ${amount} ${tokenSymbol} to pool ${poolId}`);
    
    // In a real implementation, this would interact with the blockchain
    if (!isConnected || !account) {
      console.error('Wallet not connected');
      return null;
    }
    
    try {
      const contract = getP2PInsuranceContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Example of what this would look like with a real contract
      // await contract.contribute(ethers.parseUnits(amount.toString(), 18));
      
      // For now, return mock data
      return {
        id: `contrib-${Date.now()}`,
        userId: account,
        poolId,
        amount,
        token: tokenSymbol,
        apy: 8.5,
        startDate: new Date().toISOString(),
        rewards: 0,
        poolShare: (amount / 1000000) * 100, // Simplified calculation
      };
    } catch (error) {
      console.error('Error contributing to pool:', error);
      return null;
    }
  };
  
  // Retirar de um pool
  const withdrawFromPool = async (contributionId: string, amount: number): Promise<boolean> => {
    console.log(`Withdrawing ${amount} from contribution ${contributionId}`);
    
    if (!isConnected || !account) {
      console.error('Wallet not connected');
      return false;
    }
    
    try {
      const contract = getP2PInsuranceContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Example of what this would look like with a real contract
      // await contract.withdraw(ethers.parseUnits(amount.toString(), 18));
      
      // For now, return success
      return true;
    } catch (error) {
      console.error('Error withdrawing from pool:', error);
      return false;
    }
  };
  
  // Criar uma apólice
  const createPolicy = async (
    poolId: string,
    coverageAmount: number,
    premium: number,
    duration: number,
    riskType: string
  ): Promise<InsurancePolicy | null> => {
    console.log(`Creating policy in pool ${poolId} with coverage ${coverageAmount}`);
    
    if (!isConnected || !account) {
      console.error('Wallet not connected');
      return null;
    }
    
    try {
      const contract = getP2PInsuranceContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Example of what this would look like with a real contract
      // const policyId = `policy-${Date.now()}`;
      // await contract.createPolicy(
      //   policyId,
      //   ethers.parseUnits(coverageAmount.toString(), 18),
      //   ethers.parseUnits(premium.toString(), 18),
      //   duration,
      //   riskType
      // );
      
      // For now, return mock data
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + duration * 1000);
      
      return {
        id: `policy-${Date.now()}`,
        userId: account,
        poolId,
        coverageAmount,
        premium,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        active: true,
        coverageAssets: ['ETH', 'BTC'],
        riskType: riskType as any,
      };
    } catch (error) {
      console.error('Error creating policy:', error);
      return null;
    }
  };
  
  // Criar um sinistro
  const createClaim = async (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ): Promise<InsuranceClaim | null> => {
    console.log(`Creating claim for policy ${policyId} with amount ${amount}`);
    
    if (!isConnected || !account) {
      console.error('Wallet not connected');
      return null;
    }
    
    try {
      const contract = getP2PInsuranceContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Example of what this would look like with a real contract
      // const claimId = `claim-${Date.now()}`;
      // await contract.createClaim(
      //   claimId,
      //   policyId,
      //   ethers.parseUnits(amount.toString(), 18),
      //   reason,
      //   evidence
      // );
      
      // For now, return mock data
      return {
        id: `claim-${Date.now()}`,
        policyId,
        userId: account,
        amount,
        reason,
        evidence,
        status: 'pending',
        votes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error creating claim:', error);
      return null;
    }
  };
  
  // Reclamar recompensas
  const claimRewards = async (contributionId: string): Promise<number> => {
    console.log(`Claiming rewards for contribution ${contributionId}`);
    
    if (!isConnected || !account) {
      console.error('Wallet not connected');
      return 0;
    }
    
    try {
      const contract = getP2PInsuranceContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }
      
      // Example of what this would look like with a real contract
      // const rewardsResult = await contract.claimRewards();
      // const rewards = ethers.formatUnits(rewardsResult, 18);
      
      // For now, return mock rewards
      const mockRewards = Math.random() * 100;
      return parseFloat(mockRewards.toFixed(4));
    } catch (error) {
      console.error('Error claiming rewards:', error);
      return 0;
    }
  };
  
  return {
    getPools,
    getPoolById,
    contributeToPool,
    withdrawFromPool,
    createPolicy,
    createClaim,
    claimRewards,
  };
}

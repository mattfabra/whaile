/**
 * Contract addresses for different networks
 * Update these addresses after deploying contracts
 */

export interface NetworkContracts {
  WhaileToken: string;
  WhaileFactory: string;
  WhaileRouter: string;
  WETH: string;
  LiquidityMining: string;
}

export const CONTRACT_ADDRESSES: Record<number, NetworkContracts> = {
  // Ethereum Mainnet
  1: {
    WhaileToken: '0x0000000000000000000000000000000000000000',
    WhaileFactory: '0x0000000000000000000000000000000000000000',
    WhaileRouter: '0x0000000000000000000000000000000000000000',
    WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    LiquidityMining: '0x0000000000000000000000000000000000000000'
  },
  
  // Sepolia Testnet
  11155111: {
    WhaileToken: '0x0000000000000000000000000000000000000000',
    WhaileFactory: '0x0000000000000000000000000000000000000000',
    WhaileRouter: '0x0000000000000000000000000000000000000000',
    WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    LiquidityMining: '0x0000000000000000000000000000000000000000'
  },
  
  // BSC Mainnet
  56: {
    WhaileToken: '0x0000000000000000000000000000000000000000',
    WhaileFactory: '0x0000000000000000000000000000000000000000',
    WhaileRouter: '0x0000000000000000000000000000000000000000',
    WETH: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', // WBNB
    LiquidityMining: '0x0000000000000000000000000000000000000000'
  },
  
  // BSC Testnet
  97: {
    WhaileToken: '0x0000000000000000000000000000000000000000',
    WhaileFactory: '0x0000000000000000000000000000000000000000',
    WhaileRouter: '0x0000000000000000000000000000000000000000',
    WETH: '0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd', // WBNB Testnet
    LiquidityMining: '0x0000000000000000000000000000000000000000'
  },
  
  // Polygon Mainnet
  137: {
    WhaileToken: '0x0000000000000000000000000000000000000000',
    WhaileFactory: '0x0000000000000000000000000000000000000000',
    WhaileRouter: '0x0000000000000000000000000000000000000000',
    WETH: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270', // WMATIC
    LiquidityMining: '0x0000000000000000000000000000000000000000'
  },
  
  // Hardhat Local
  31337: {
    WhaileToken: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    WhaileFactory: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
    WhaileRouter: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
    WETH: '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9',
    LiquidityMining: '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9'
  }
};

export function getContractAddresses(chainId: number): NetworkContracts | null {
  return CONTRACT_ADDRESSES[chainId] || null;
}

export function isContractDeployed(chainId: number): boolean {
  const contracts = getContractAddresses(chainId);
  if (!contracts) return false;
  
  // Check if contracts are deployed (not zero address)
  return contracts.WhaileToken !== '0x0000000000000000000000000000000000000000';
}

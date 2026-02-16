// Smart Contract Addresses
// Update these after deployment

export interface NetworkContracts {
  WhaileToken: string;
  WhaileFactory: string;
  WhaileRouter: string;
  WETH: string;
  LiquidityMining: string;
  WhaileStaking?: string;
  WhaileGovernor?: string;
  WhaileTimelock?: string;
}

export const CONTRACT_ADDRESSES: Record<number, NetworkContracts> = {
  // Hardhat/Localhost
  31337: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  },
  // Ethereum Mainnet
  1: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  },
  // Sepolia Testnet
  11155111: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  },
  // BSC Mainnet
  56: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  },
  // BSC Testnet
  97: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  },
  // Polygon
  137: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: '',
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: ''
  }
};

export function getContractAddresses(chainId: number): NetworkContracts | null {
  return CONTRACT_ADDRESSES[chainId] || null;
}

export function isContractDeployed(chainId: number): boolean {
  const contracts = getContractAddresses(chainId);
  if (!contracts) return false;
  
  // Check if contracts are deployed (not zero address)
  return contracts.WhaileToken !== '' && contracts.WhaileToken !== '0x0000000000000000000000000000000000000000';
}

export function isSupportedChain(chainId: number): boolean {
  return chainId in CONTRACT_ADDRESSES;
}

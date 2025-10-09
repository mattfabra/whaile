import { ethers } from 'ethers';

export interface NetworkConfig {
  chainId: number;
  name: string;
  displayName: string;
  rpcUrls: string[]; // Multiple URLs for fallback
  blockExplorerUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isTestnet: boolean;
}

export const SUPPORTED_NETWORKS: Record<string, NetworkConfig> = {
  ethereum: {
    chainId: 1,
    name: 'ethereum',
    displayName: 'Ethereum Mainnet',
    rpcUrls: [
      'https://eth.llamarpc.com',
      'https://rpc.ankr.com/eth',
      'https://cloudflare-eth.com'
    ],
    blockExplorerUrls: ['https://etherscan.io'],
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    isTestnet: false
  },
  sepolia: {
    chainId: 11155111,
    name: 'sepolia',
    displayName: 'Sepolia Testnet',
    rpcUrls: [
      'https://rpc.sepolia.org',
      'https://rpc2.sepolia.org',
      'https://ethereum-sepolia.publicnode.com'
    ],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
    nativeCurrency: {
      name: 'Sepolia Ether',
      symbol: 'ETH',
      decimals: 18
    },
    isTestnet: true
  },
  bsc: {
    chainId: 56,
    name: 'bsc',
    displayName: 'BNB Smart Chain',
    rpcUrls: [
      'https://bsc-dataseed1.binance.org',
      'https://bsc-dataseed2.binance.org',
      'https://rpc.ankr.com/bsc'
    ],
    blockExplorerUrls: ['https://bscscan.com'],
    nativeCurrency: {
      name: 'BNB',
      symbol: 'BNB',
      decimals: 18
    },
    isTestnet: false
  },
  bscTestnet: {
    chainId: 97,
    name: 'bscTestnet',
    displayName: 'BNB Testnet',
    rpcUrls: [
      'https://data-seed-prebsc-1-s1.binance.org:8545',
      'https://data-seed-prebsc-2-s1.binance.org:8545'
    ],
    blockExplorerUrls: ['https://testnet.bscscan.com'],
    nativeCurrency: {
      name: 'Test BNB',
      symbol: 'tBNB',
      decimals: 18
    },
    isTestnet: true
  },
  polygon: {
    chainId: 137,
    name: 'polygon',
    displayName: 'Polygon',
    rpcUrls: [
      'https://polygon-rpc.com',
      'https://rpc-mainnet.maticvigil.com',
      'https://rpc.ankr.com/polygon'
    ],
    blockExplorerUrls: ['https://polygonscan.com'],
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18
    },
    isTestnet: false
  },
  polygonAmoy: {
    chainId: 80002,
    name: 'polygonAmoy',
    displayName: 'Polygon Amoy Testnet',
    rpcUrls: [
      'https://rpc-amoy.polygon.technology',
      'https://polygon-amoy.drpc.org'
    ],
    blockExplorerUrls: ['https://amoy.polygonscan.com'],
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18
    },
    isTestnet: true
  },
  arbitrum: {
    chainId: 42161,
    name: 'arbitrum',
    displayName: 'Arbitrum One',
    rpcUrls: [
      'https://arb1.arbitrum.io/rpc',
      'https://arbitrum.llamarpc.com',
      'https://rpc.ankr.com/arbitrum'
    ],
    blockExplorerUrls: ['https://arbiscan.io'],
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    isTestnet: false
  },
  optimism: {
    chainId: 10,
    name: 'optimism',
    displayName: 'Optimism',
    rpcUrls: [
      'https://mainnet.optimism.io',
      'https://optimism.llamarpc.com',
      'https://rpc.ankr.com/optimism'
    ],
    blockExplorerUrls: ['https://optimistic.etherscan.io'],
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    isTestnet: false
  },
  base: {
    chainId: 8453,
    name: 'base',
    displayName: 'Base',
    rpcUrls: [
      'https://mainnet.base.org',
      'https://base.llamarpc.com',
      'https://rpc.ankr.com/base'
    ],
    blockExplorerUrls: ['https://basescan.org'],
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    isTestnet: false
  }
};

export class NetworkService {
  private providers: Map<string, ethers.JsonRpcProvider> = new Map();
  private currentNetwork: string;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private rpcUrlIndex: Map<string, number> = new Map();
  private networkChangeListeners: Set<(networkKey: string) => void> = new Set();

  constructor(initialNetwork: string = 'ethereum') {
    this.currentNetwork = initialNetwork;
    this.initializeProviders();
  }

  private initializeProviders() {
    Object.entries(SUPPORTED_NETWORKS).forEach(([key, config]) => {
      const provider = this.createProviderWithFallback(config);
      this.providers.set(key, provider);
    });
  }

  private createProviderWithFallback(config: NetworkConfig): ethers.JsonRpcProvider {
    const currentIndex = this.rpcUrlIndex.get(config.name) || 0;
    const provider = new ethers.JsonRpcProvider(config.rpcUrls[currentIndex], {
      chainId: config.chainId,
      name: config.name
    });

    // Add fallback logic
    provider.on('error', async (error) => {
      console.error(`Provider error for ${config.name}:`, error);
      await this.switchToNextRpcUrl(config.name);
    });

    return provider;
  }

  private async switchToNextRpcUrl(networkKey: string): Promise<void> {
    const config = SUPPORTED_NETWORKS[networkKey];
    if (!config || config.rpcUrls.length <= 1) return;

    const currentIndex = this.rpcUrlIndex.get(networkKey) || 0;
    const nextIndex = (currentIndex + 1) % config.rpcUrls.length;
    
    console.log(`Switching ${networkKey} to RPC #${nextIndex}: ${config.rpcUrls[nextIndex]}`);
    
    this.rpcUrlIndex.set(networkKey, nextIndex);
    const newProvider = new ethers.JsonRpcProvider(config.rpcUrls[nextIndex], {
      chainId: config.chainId,
      name: config.name
    });
    
    this.providers.set(networkKey, newProvider);
  }

  async switchNetwork(networkKey: string): Promise<boolean> {
    if (!SUPPORTED_NETWORKS[networkKey]) {
      throw new Error(`Unsupported network: ${networkKey}`);
    }

    try {
      const previousNetwork = this.currentNetwork;
      this.currentNetwork = networkKey;
      
      // Save preference
      if (typeof window !== 'undefined') {
        localStorage.setItem('whaile_preferred_network', networkKey);
      }
      
      // Notify listeners
      this.notifyNetworkChange(networkKey);
      
      console.log(`Network switched: ${previousNetwork} → ${networkKey}`);
      return true;
    } catch (error) {
      console.error('Failed to switch network:', error);
      return false;
    }
  }

  onNetworkChange(listener: (networkKey: string) => void): () => void {
    this.networkChangeListeners.add(listener);
    return () => this.networkChangeListeners.delete(listener);
  }

  private notifyNetworkChange(networkKey: string): void {
    this.networkChangeListeners.forEach(listener => {
      try {
        listener(networkKey);
      } catch (error) {
        console.error('Error in network change listener:', error);
      }
    });
  }

  getCurrentNetwork(): NetworkConfig {
    return SUPPORTED_NETWORKS[this.currentNetwork];
  }

  getCurrentNetworkKey(): string {
    return this.currentNetwork;
  }

  async getProvider(networkKey?: string): Promise<ethers.JsonRpcProvider> {
    const network = networkKey || this.currentNetwork;
    let provider = this.providers.get(network);
    
    if (!provider) {
      throw new Error(`No provider for network: ${network}`);
    }

    // Retry logic: test provider and switch if needed
    try {
      await provider.getBlockNumber();
    } catch (error) {
      console.warn(`Provider for ${network} failed, attempting fallback...`);
      await this.switchToNextRpcUrl(network);
      provider = this.providers.get(network);
      if (!provider) {
        throw new Error(`No working provider for network: ${network}`);
      }
    }
    
    return provider;
  }

  getProviderSync(networkKey?: string): ethers.JsonRpcProvider {
    const network = networkKey || this.currentNetwork;
    const provider = this.providers.get(network);
    
    if (!provider) {
      throw new Error(`No provider for network: ${network}`);
    }
    
    return provider;
  }

  getAllNetworks(): NetworkConfig[] {
    return Object.values(SUPPORTED_NETWORKS);
  }

  getMainnets(): NetworkConfig[] {
    return Object.values(SUPPORTED_NETWORKS).filter(n => !n.isTestnet);
  }

  getTestnets(): NetworkConfig[] {
    return Object.values(SUPPORTED_NETWORKS).filter(n => n.isTestnet);
  }

  getNetworkByChainId(chainId: number): NetworkConfig | undefined {
    return Object.values(SUPPORTED_NETWORKS).find(n => n.chainId === chainId);
  }

  async checkProviderHealth(networkKey: string): Promise<boolean> {
    try {
      const provider = await this.getProvider(networkKey);
      const blockNumber = await provider.getBlockNumber();
      return blockNumber > 0;
    } catch (error) {
      console.error(`Health check failed for ${networkKey}:`, error);
      return false;
    }
  }

  async getBalance(address: string, networkKey?: string): Promise<string> {
    const provider = await this.getProvider(networkKey);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  }

  async getGasPrice(networkKey?: string): Promise<string> {
    const provider = await this.getProvider(networkKey);
    const feeData = await provider.getFeeData();
    const gasPrice = feeData.gasPrice || BigInt(0);
    return ethers.formatUnits(gasPrice, 'gwei');
  }

  async getBlockNumber(networkKey?: string): Promise<number> {
    const provider = await this.getProvider(networkKey);
    return await provider.getBlockNumber();
  }

  startHealthCheck(intervalMs: number = 30000) {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(async () => {
      const isHealthy = await this.checkProviderHealth(this.currentNetwork);
      if (!isHealthy) {
        console.warn(`Provider unhealthy for ${this.currentNetwork}, attempting to reconnect...`);
        // Reinitialize provider
        const config = SUPPORTED_NETWORKS[this.currentNetwork];
        const newProvider = this.createProviderWithFallback(config);
        this.providers.set(this.currentNetwork, newProvider);
      }
    }, intervalMs);
  }

  stopHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  destroy() {
    this.stopHealthCheck();
    this.providers.clear();
    this.networkChangeListeners.clear();
    this.rpcUrlIndex.clear();
  }
}

// Singleton instance
let networkServiceInstance: NetworkService | null = null;

export const getNetworkService = (): NetworkService => {
  if (!networkServiceInstance) {
    const preferredNetwork = typeof window !== 'undefined' 
      ? localStorage.getItem('whaile_preferred_network') || 'ethereum'
      : 'ethereum';
    networkServiceInstance = new NetworkService(preferredNetwork);
  }
  return networkServiceInstance;
};

export const resetNetworkService = () => {
  if (networkServiceInstance) {
    networkServiceInstance.destroy();
    networkServiceInstance = null;
  }
};

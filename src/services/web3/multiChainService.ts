import { ethers } from 'ethers';

export interface ChainConfig {
  id: number;
  name: string;
  rpcUrl: string;
  explorerUrl: string;
  nativeCurrency: {
    symbol: string;
    decimals: number;
  };
  supportedTokens: string[];
}

export const SUPPORTED_CHAINS: Record<string, ChainConfig> = {
  ethereum: {
    id: 1,
    name: 'Ethereum',
    rpcUrl: 'https://eth-mainnet.g.alchemy.com/v2/demo',
    explorerUrl: 'https://etherscan.io',
    nativeCurrency: { symbol: 'ETH', decimals: 18 },
    supportedTokens: ['USDC', 'USDT', 'DAI', 'WBTC']
  },
  bsc: {
    id: 56,
    name: 'Binance Smart Chain',
    rpcUrl: 'https://bsc-dataseed.binance.org',
    explorerUrl: 'https://bscscan.com',
    nativeCurrency: { symbol: 'BNB', decimals: 18 },
    supportedTokens: ['BUSD', 'CAKE', 'XVS']
  },
  polygon: {
    id: 137,
    name: 'Polygon',
    rpcUrl: 'https://polygon-rpc.com',
    explorerUrl: 'https://polygonscan.com',
    nativeCurrency: { symbol: 'MATIC', decimals: 18 },
    supportedTokens: ['USDC', 'WETH', 'AAVE']
  },
  arbitrum: {
    id: 42161,
    name: 'Arbitrum',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    explorerUrl: 'https://arbiscan.io',
    nativeCurrency: { symbol: 'ETH', decimals: 18 },
    supportedTokens: ['ARB', 'GMX']
  }
};

export class MultiChainService {
  private providers: Map<string, ethers.JsonRpcProvider> = new Map();
  private currentChain: string = 'ethereum';

  constructor() {
    this.initializeProviders();
  }

  private initializeProviders() {
    Object.entries(SUPPORTED_CHAINS).forEach(([key, config]) => {
      const provider = new ethers.JsonRpcProvider(config.rpcUrl);
      this.providers.set(key, provider);
    });
  }

  async switchChain(chainKey: string): Promise<boolean> {
    if (!SUPPORTED_CHAINS[chainKey]) {
      throw new Error(`Unsupported chain: ${chainKey}`);
    }

    try {
      this.currentChain = chainKey;
      return true;
    } catch (error) {
      console.error('Failed to switch chain:', error);
      return false;
    }
  }

  getCurrentChain(): ChainConfig {
    return SUPPORTED_CHAINS[this.currentChain];
  }

  getProvider(chainKey?: string): ethers.JsonRpcProvider {
    const chain = chainKey || this.currentChain;
    const provider = this.providers.get(chain);
    if (!provider) {
      throw new Error(`No provider for chain: ${chain}`);
    }
    return provider;
  }

  async getBalance(address: string, chainKey?: string): Promise<string> {
    const provider = this.getProvider(chainKey);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  }

  async estimateGasFee(to: string, data: string, chainKey?: string): Promise<{
    gasLimit: string;
    gasPrice: string;
    estimatedFee: string;
  }> {
    const provider = this.getProvider(chainKey);
    
    const gasLimit = await provider.estimateGas({ to, data });
    const feeData = await provider.getFeeData();
    const gasPrice = feeData.gasPrice || BigInt(0);
    
    const estimatedFee = ethers.formatEther(gasLimit * gasPrice);
    
    return {
      gasLimit: gasLimit.toString(),
      gasPrice: ethers.formatUnits(gasPrice, 'gwei'),
      estimatedFee
    };
  }

  async getCrossChainQuote(
    fromChain: string,
    toChain: string,
    token: string,
    amount: string
  ): Promise<{
    bridgeFee: string;
    estimatedTime: string;
    route: string[];
  }> {
    // Simulate cross-chain bridge quote
    const baseFee = parseFloat(amount) * 0.001; // 0.1% bridge fee
    const estimatedTime = fromChain === toChain ? '1 min' : '5-10 mins';
    
    return {
      bridgeFee: baseFee.toString(),
      estimatedTime,
      route: [fromChain, toChain]
    };
  }
}

export const multiChainService = new MultiChainService();
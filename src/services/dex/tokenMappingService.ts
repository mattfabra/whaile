import { SUPPORTED_TOKENS } from '@/services/contracts/contractConfig';

/**
 * Service to map token symbols to their on-chain addresses
 * across different networks
 */
class TokenMappingService {
  // Network-specific token addresses
  private tokenAddresses: Record<number, Record<string, string>> = {
    // Ethereum Mainnet
    1: {
      'WETH': '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
      'USDC': '0xA0b86a33E6441c1A0CF0F03080A4B73C8A36F0F7',
      'USDT': '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      'DAI': '0x6B175474E89094C44Da98b954EedeAC495271d0F',
      'WBTC': '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599'
    },
    // Sepolia Testnet
    11155111: {
      'WETH': '0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9',
      'USDC': '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
      'USDT': '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06',
      'DAI': '0x3e622317f8C93f7328350cF0B56d9eD4C620C5d6',
      'WBTC': '0x92f3B59a79bFf5dc60c0d59eA13a44D082B2bdFC'
    },
    // Polygon Mainnet
    137: {
      'WETH': '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619',
      'USDC': '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
      'USDT': '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
      'DAI': '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063',
      'WBTC': '0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6'
    },
    // BSC Mainnet
    56: {
      'WETH': '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
      'USDC': '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
      'USDT': '0x55d398326f99059fF775485246999027B3197955',
      'DAI': '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3',
      'WBTC': '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c'
    },
    // Local Hardhat
    31337: {
      'WETH': '0x0000000000000000000000000000000000000001',
      'USDC': '0x0000000000000000000000000000000000000002',
      'USDT': '0x0000000000000000000000000000000000000003',
      'DAI': '0x0000000000000000000000000000000000000004',
      'WBTC': '0x0000000000000000000000000000000000000005'
    }
  };

  /**
   * Get token address by symbol for a specific chain
   */
  getTokenAddress(symbol: string, chainId: number): string {
    const chainAddresses = this.tokenAddresses[chainId];
    if (!chainAddresses) {
      throw new Error(`Network ${chainId} not supported`);
    }

    const address = chainAddresses[symbol.toUpperCase()];
    if (!address) {
      throw new Error(`Token ${symbol} not found on network ${chainId}`);
    }

    return address;
  }

  /**
   * Get token info by symbol
   */
  getTokenInfo(symbol: string) {
    const token = SUPPORTED_TOKENS.find(t => t.symbol === symbol.toUpperCase());
    if (!token) {
      throw new Error(`Token ${symbol} not found in supported tokens`);
    }
    return token;
  }

  /**
   * Check if token is supported on a network
   */
  isTokenSupported(symbol: string, chainId: number): boolean {
    try {
      this.getTokenAddress(symbol, chainId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get all supported tokens for a network
   */
  getSupportedTokens(chainId: number): string[] {
    const chainAddresses = this.tokenAddresses[chainId];
    return chainAddresses ? Object.keys(chainAddresses) : [];
  }
}

export const tokenMappingService = new TokenMappingService();

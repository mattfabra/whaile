import { ethers } from 'ethers';
import { getNetworkService } from './networkService';

// ERC-20 ABI (apenas as funções essenciais)
const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)'
];

export interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply?: string;
}

export interface TokenBalance {
  tokenAddress: string;
  balance: string; // formatted with decimals
  balanceRaw: string; // raw BigInt string
  symbol: string;
  decimals: number;
}

export class TokenService {
  /**
   * Obtém informações de um token ERC-20
   */
  static async getTokenInfo(
    tokenAddress: string,
    networkKey?: string
  ): Promise<TokenInfo> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);

      const [name, symbol, decimals, totalSupply] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.decimals(),
        contract.totalSupply().catch(() => undefined)
      ]);

      return {
        address: tokenAddress,
        name,
        symbol,
        decimals: Number(decimals),
        totalSupply: totalSupply ? ethers.formatUnits(totalSupply, decimals) : undefined
      };
    } catch (error) {
      console.error('Error getting token info:', error);
      throw new Error('Failed to get token information. Invalid token address?');
    }
  }

  /**
   * Obtém o saldo de um token para um endereço
   */
  static async getTokenBalance(
    tokenAddress: string,
    walletAddress: string,
    networkKey?: string
  ): Promise<TokenBalance> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);

      const [balance, symbol, decimals] = await Promise.all([
        contract.balanceOf(walletAddress),
        contract.symbol(),
        contract.decimals()
      ]);

      return {
        tokenAddress,
        balance: ethers.formatUnits(balance, decimals),
        balanceRaw: balance.toString(),
        symbol,
        decimals: Number(decimals)
      };
    } catch (error) {
      console.error('Error getting token balance:', error);
      throw new Error('Failed to get token balance');
    }
  }

  /**
   * Obtém o allowance de um token
   */
  static async getAllowance(
    tokenAddress: string,
    ownerAddress: string,
    spenderAddress: string,
    networkKey?: string
  ): Promise<string> {
    const networkService = getNetworkService();
    const provider = await networkService.getProvider(networkKey);

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      const decimals = await contract.decimals();
      const allowance = await contract.allowance(ownerAddress, spenderAddress);

      return ethers.formatUnits(allowance, decimals);
    } catch (error) {
      console.error('Error getting allowance:', error);
      throw new Error('Failed to get token allowance');
    }
  }

  /**
   * Aprova um spender para gastar tokens
   */
  static async approveToken(
    signer: ethers.Wallet,
    tokenAddress: string,
    spenderAddress: string,
    amount: string, // in token units (e.g., "100" for 100 USDC)
    networkKey?: string
  ): Promise<ethers.TransactionResponse> {
    if (!signer.provider) {
      throw new Error('Signer must be connected to a provider');
    }

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      const decimals = await contract.decimals();
      
      // Convert amount to raw units
      const amountRaw = ethers.parseUnits(amount, decimals);

      const tx = await contract.approve(spenderAddress, amountRaw);
      return tx;
    } catch (error: any) {
      console.error('Error approving token:', error);
      
      if (error.code === 'INSUFFICIENT_FUNDS') {
        throw new Error('Saldo insuficiente para pagar o gas');
      }
      
      throw new Error('Falha ao aprovar token');
    }
  }

  /**
   * Aprova quantidade máxima (útil para DEXs)
   */
  static async approveMaxToken(
    signer: ethers.Wallet,
    tokenAddress: string,
    spenderAddress: string,
    networkKey?: string
  ): Promise<ethers.TransactionResponse> {
    if (!signer.provider) {
      throw new Error('Signer must be connected to a provider');
    }

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      
      // Max uint256
      const maxAmount = ethers.MaxUint256;

      const tx = await contract.approve(spenderAddress, maxAmount);
      return tx;
    } catch (error: any) {
      console.error('Error approving max token:', error);
      throw new Error('Falha ao aprovar token');
    }
  }

  /**
   * Transfere tokens ERC-20
   */
  static async transferToken(
    signer: ethers.Wallet,
    tokenAddress: string,
    toAddress: string,
    amount: string, // in token units
    networkKey?: string
  ): Promise<ethers.TransactionResponse> {
    if (!signer.provider) {
      throw new Error('Signer must be connected to a provider');
    }

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      const decimals = await contract.decimals();
      
      // Convert amount to raw units
      const amountRaw = ethers.parseUnits(amount, decimals);

      const tx = await contract.transfer(toAddress, amountRaw);
      return tx;
    } catch (error: any) {
      console.error('Error transferring token:', error);
      
      if (error.code === 'INSUFFICIENT_FUNDS') {
        throw new Error('Saldo insuficiente para a transferência');
      }
      
      throw new Error('Falha ao transferir token');
    }
  }

  /**
   * Obtém saldos de múltiplos tokens
   */
  static async getMultipleTokenBalances(
    tokenAddresses: string[],
    walletAddress: string,
    networkKey?: string
  ): Promise<TokenBalance[]> {
    try {
      const balances = await Promise.all(
        tokenAddresses.map(address => 
          this.getTokenBalance(address, walletAddress, networkKey).catch(() => null)
        )
      );

      return balances.filter((b): b is TokenBalance => b !== null);
    } catch (error) {
      console.error('Error getting multiple token balances:', error);
      return [];
    }
  }

  /**
   * Valida se um endereço é um contrato ERC-20 válido
   */
  static async isValidERC20(
    tokenAddress: string,
    networkKey?: string
  ): Promise<boolean> {
    try {
      const info = await this.getTokenInfo(tokenAddress, networkKey);
      return !!(info.name && info.symbol && info.decimals);
    } catch {
      return false;
    }
  }

  /**
   * Estima o gas para aprovação de token
   */
  static async estimateApprovalGas(
    signer: ethers.Wallet,
    tokenAddress: string,
    spenderAddress: string,
    amount: string,
    networkKey?: string
  ): Promise<string> {
    if (!signer.provider) {
      throw new Error('Signer must be connected to a provider');
    }

    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      const decimals = await contract.decimals();
      const amountRaw = ethers.parseUnits(amount, decimals);

      const gasEstimate = await contract.approve.estimateGas(spenderAddress, amountRaw);
      return gasEstimate.toString();
    } catch (error) {
      console.error('Error estimating approval gas:', error);
      // Return safer default with buffer
      return '65000';
    }
  }

  /**
   * Tokens populares por rede (para referência rápida)
   */
  static getPopularTokens(networkKey: string): Array<{ address: string; symbol: string; name: string }> {
    const tokens: Record<string, Array<{ address: string; symbol: string; name: string }>> = {
      ethereum: [
        { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', symbol: 'USDC', name: 'USD Coin' },
        { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', symbol: 'USDT', name: 'Tether USD' },
        { address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', symbol: 'DAI', name: 'Dai Stablecoin' },
        { address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', symbol: 'WBTC', name: 'Wrapped Bitcoin' },
      ],
      polygon: [
        { address: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', symbol: 'USDC', name: 'USD Coin' },
        { address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', symbol: 'USDT', name: 'Tether USD' },
        { address: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', symbol: 'DAI', name: 'Dai Stablecoin' },
      ],
      bsc: [
        { address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', symbol: 'USDC', name: 'USD Coin' },
        { address: '0x55d398326f99059fF775485246999027B3197955', symbol: 'USDT', name: 'Tether USD' },
        { address: '0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56', symbol: 'BUSD', name: 'Binance USD' },
      ]
    };

    return tokens[networkKey] || [];
  }
}

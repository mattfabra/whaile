/**
 * Network Service — Solana-focused
 * 
 * Mantém a interface anterior para compatibilidade,
 * mas agora usa exclusivamente Solana via VITE_SOLANA_RPC_URL.
 */
import { Connection } from '@solana/web3.js';
import { getActiveNetwork, getActiveRpcUrl, SUPPORTED_NETWORKS as NETWORK_CONFIGS, type NetworkConfig as CentralNetworkConfig } from '@/config/network.config';
import { getSolanaConnection } from '@/services/solana/rpc';

export interface NetworkConfig {
  chainId: number;
  name: string;
  displayName: string;
  rpcUrls: string[];
  blockExplorerUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isTestnet: boolean;
}

// Rede Solana como única rede suportada
export const SUPPORTED_NETWORKS: Record<string, NetworkConfig> = {
  solana: {
    chainId: 0, // Solana não usa chainId EVM
    name: 'solana',
    displayName: 'Solana',
    rpcUrls: [getActiveRpcUrl()],
    blockExplorerUrls: ['https://solscan.io'],
    nativeCurrency: {
      name: 'SOL',
      symbol: 'SOL',
      decimals: 9,
    },
    isTestnet: false,
  },
};

export class NetworkService {
  private connection: Connection;
  private currentNetwork: string = 'solana';
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private networkChangeListeners: Set<(networkKey: string) => void> = new Set();

  constructor(_initialNetwork: string = 'solana') {
    this.currentNetwork = 'solana';
    this.connection = getSolanaConnection();
  }

  /** Retorna a Connection Solana */
  getConnection(): Connection {
    return this.connection;
  }

  async switchNetwork(_networkKey: string): Promise<boolean> {
    // Apenas Solana suportada por agora
    console.log('[NetworkService] Solana é a única rede ativa.');
    return true;
  }

  onNetworkChange(listener: (networkKey: string) => void): () => void {
    this.networkChangeListeners.add(listener);
    return () => this.networkChangeListeners.delete(listener);
  }

  getCurrentNetwork(): NetworkConfig {
    return SUPPORTED_NETWORKS.solana;
  }

  getCurrentNetworkKey(): string {
    return 'solana';
  }

  // Compatibilidade: retorna um objeto mínimo que satisfaz chamadores antigos
  getProviderSync(_networkKey?: string): any {
    return {
      getBalance: async () => BigInt(0),
      getBlockNumber: async () => 0,
      getNetwork: async () => ({ chainId: BigInt(0), name: 'solana' }),
    };
  }

  async getProvider(_networkKey?: string): Promise<any> {
    return this.getProviderSync();
  }

  getAllNetworks(): NetworkConfig[] {
    return Object.values(SUPPORTED_NETWORKS);
  }

  getMainnets(): NetworkConfig[] {
    return Object.values(SUPPORTED_NETWORKS).filter(n => !n.isTestnet);
  }

  getTestnets(): NetworkConfig[] {
    return [];
  }

  getNetworkByChainId(_chainId: number): NetworkConfig | undefined {
    return SUPPORTED_NETWORKS.solana;
  }

  async checkProviderHealth(_networkKey: string): Promise<boolean> {
    try {
      const slot = await this.connection.getSlot();
      return slot > 0;
    } catch {
      return false;
    }
  }

  async getBalance(address: string): Promise<string> {
    try {
      const { PublicKey } = await import('@solana/web3.js');
      const pubkey = new PublicKey(address);
      const lamports = await this.connection.getBalance(pubkey);
      return (lamports / 1e9).toString();
    } catch {
      return '0';
    }
  }

  startHealthCheck(intervalMs: number = 60000) {
    if (this.healthCheckInterval) clearInterval(this.healthCheckInterval);
    this.healthCheckInterval = setInterval(async () => {
      await this.checkProviderHealth('solana');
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
    this.networkChangeListeners.clear();
  }
}

let networkServiceInstance: NetworkService | null = null;

export const getNetworkService = (): NetworkService => {
  if (!networkServiceInstance) {
    networkServiceInstance = new NetworkService('solana');
  }
  return networkServiceInstance;
};

export const resetNetworkService = () => {
  if (networkServiceInstance) {
    networkServiceInstance.destroy();
    networkServiceInstance = null;
  }
};

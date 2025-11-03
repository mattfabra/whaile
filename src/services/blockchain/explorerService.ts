/**
 * Block Explorer Service
 * Generates URLs and manages links to various blockchain explorers
 */

interface ExplorerConfig {
  name: string;
  baseUrl: string;
  paths: {
    tx: string;
    address: string;
    token: string;
  };
}

const EXPLORERS: Record<string, ExplorerConfig> = {
  ethereum: {
    name: 'Etherscan',
    baseUrl: 'https://etherscan.io',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  sepolia: {
    name: 'Sepolia Etherscan',
    baseUrl: 'https://sepolia.etherscan.io',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  bsc: {
    name: 'BscScan',
    baseUrl: 'https://bscscan.com',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  'bsc-testnet': {
    name: 'BscScan Testnet',
    baseUrl: 'https://testnet.bscscan.com',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  polygon: {
    name: 'PolygonScan',
    baseUrl: 'https://polygonscan.com',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  'polygon-amoy': {
    name: 'PolygonScan Amoy',
    baseUrl: 'https://amoy.polygonscan.com',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  arbitrum: {
    name: 'Arbiscan',
    baseUrl: 'https://arbiscan.io',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  optimism: {
    name: 'Optimistic Etherscan',
    baseUrl: 'https://optimistic.etherscan.io',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  base: {
    name: 'BaseScan',
    baseUrl: 'https://basescan.org',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  },
  avalanche: {
    name: 'SnowTrace',
    baseUrl: 'https://snowtrace.io',
    paths: { tx: '/tx/', address: '/address/', token: '/token/' }
  }
};

export type ExplorerType = 'tx' | 'address' | 'token';

export class ExplorerService {
  /**
   * Get the explorer configuration for a network
   */
  static getExplorerConfig(networkKey: string): ExplorerConfig | null {
    return EXPLORERS[networkKey.toLowerCase()] || null;
  }

  /**
   * Get the explorer name for a network
   */
  static getExplorerName(networkKey: string): string {
    const config = this.getExplorerConfig(networkKey);
    return config?.name || 'Block Explorer';
  }

  /**
   * Generate explorer URL for a transaction, address, or token
   */
  static getExplorerUrl(
    networkKey: string,
    type: ExplorerType,
    value: string
  ): string | null {
    const config = this.getExplorerConfig(networkKey);
    if (!config) return null;

    return `${config.baseUrl}${config.paths[type]}${value}`;
  }

  /**
   * Open explorer URL in a new tab
   */
  static openInExplorer(
    networkKey: string,
    type: ExplorerType,
    value: string
  ): void {
    const url = this.getExplorerUrl(networkKey, type, value);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  /**
   * Check if explorer is available for a network
   */
  static isExplorerAvailable(networkKey: string): boolean {
    return !!this.getExplorerConfig(networkKey);
  }
}

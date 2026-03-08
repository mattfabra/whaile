/**
 * Block Explorer Service — Solana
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
  solana: {
    name: 'Solscan',
    baseUrl: 'https://solscan.io',
    paths: { tx: '/tx/', address: '/account/', token: '/token/' },
  },
};

export type ExplorerType = 'tx' | 'address' | 'token';

export class ExplorerService {
  static getExplorerConfig(_networkKey?: string): ExplorerConfig {
    return EXPLORERS.solana;
  }

  static getExplorerName(_networkKey?: string): string {
    return 'Solscan';
  }

  static getExplorerUrl(
    _networkKey: string,
    type: ExplorerType,
    value: string
  ): string {
    const config = EXPLORERS.solana;
    return `${config.baseUrl}${config.paths[type]}${value}`;
  }

  static openInExplorer(
    networkKey: string,
    type: ExplorerType,
    value: string
  ): void {
    const url = this.getExplorerUrl(networkKey, type, value);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  static isExplorerAvailable(_networkKey?: string): boolean {
    return true;
  }
}

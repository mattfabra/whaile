/**
 * Mapeamento centralizado de redes blockchain
 * Rede ativa: Solana
 */

export interface NetworkInfo {
  chainId: number;
  name: string;
  symbol: string;
  icon: string;
  isTestnet: boolean;
  explorerUrl?: string;
  rpcUrl?: string;
}

export const NETWORK_MAP: Record<number, NetworkInfo> = {
  0: {
    chainId: 0,
    name: 'Solana',
    symbol: 'SOL',
    icon: '◎',
    isTestnet: false,
    explorerUrl: 'https://solscan.io',
  },
};

export const SUPPORTED_CHAIN_IDS = Object.keys(NETWORK_MAP).map(Number);

export const getNetworkInfo = (chainId: number | null): NetworkInfo | null => {
  // Sempre retorna Solana como rede ativa
  return NETWORK_MAP[0] || null;
};

export const isNetworkSupported = (_chainId: number | null): boolean => {
  return true; // Solana é sempre suportada
};

export const getNetworkName = (_chainId: number | null): string => {
  return 'Solana';
};

export const getNetworkIcon = (_chainId: number | null): string => {
  return '◎';
};

export const isTestnet = (_chainId: number | null): boolean => {
  return false;
};

export const getExplorerUrl = (_chainId: number | null): string => {
  return 'https://solscan.io';
};

export const getMainnets = (): NetworkInfo[] => {
  return Object.values(NETWORK_MAP).filter(n => !n.isTestnet);
};

export const getTestnets = (): NetworkInfo[] => {
  return [];
};

export const getAllNetworks = (): NetworkInfo[] => {
  return Object.values(NETWORK_MAP);
};

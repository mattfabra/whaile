
// Mapeamento centralizado de redes blockchain por chainId
// Nenhuma rede deve depender de inferência automática

export interface NetworkInfo {
  chainId: number;
  name: string;
  symbol: string;
  icon: string;
  isTestnet: boolean;
  explorerUrl?: string;
  rpcUrl?: string;
}

// Mapeamento explícito de todas as redes suportadas
export const NETWORK_MAP: Record<number, NetworkInfo> = {
  // Mainnets
  1: {
    chainId: 1,
    name: 'Ethereum',
    symbol: 'ETH',
    icon: '⟠',
    isTestnet: false,
    explorerUrl: 'https://etherscan.io'
  },
  56: {
    chainId: 56,
    name: 'BNB Chain',
    symbol: 'BNB',
    icon: '⛓',
    isTestnet: false,
    explorerUrl: 'https://bscscan.com'
  },
  137: {
    chainId: 137,
    name: 'Polygon',
    symbol: 'MATIC',
    icon: '⬡',
    isTestnet: false,
    explorerUrl: 'https://polygonscan.com'
  },
  42161: {
    chainId: 42161,
    name: 'Arbitrum One',
    symbol: 'ETH',
    icon: '🔵',
    isTestnet: false,
    explorerUrl: 'https://arbiscan.io'
  },
  10: {
    chainId: 10,
    name: 'Optimism',
    symbol: 'ETH',
    icon: '🔴',
    isTestnet: false,
    explorerUrl: 'https://optimistic.etherscan.io'
  },
  8453: {
    chainId: 8453,
    name: 'Base',
    symbol: 'ETH',
    icon: '🔷',
    isTestnet: false,
    explorerUrl: 'https://basescan.org'
  },
  
  // Testnets
  11155111: {
    chainId: 11155111,
    name: 'Sepolia',
    symbol: 'ETH',
    icon: '⟠',
    isTestnet: true,
    explorerUrl: 'https://sepolia.etherscan.io'
  },
  97: {
    chainId: 97,
    name: 'BNB Testnet',
    symbol: 'tBNB',
    icon: '⛓',
    isTestnet: true,
    explorerUrl: 'https://testnet.bscscan.com'
  }
};

// Lista de chainIds suportados
export const SUPPORTED_CHAIN_IDS = Object.keys(NETWORK_MAP).map(Number);

// Helpers

/**
 * Retorna informações da rede ou null se não suportada
 */
export const getNetworkInfo = (chainId: number | null): NetworkInfo | null => {
  if (chainId === null) return null;
  return NETWORK_MAP[chainId] || null;
};

/**
 * Verifica se uma rede é suportada
 */
export const isNetworkSupported = (chainId: number | null): boolean => {
  if (chainId === null) return false;
  return chainId in NETWORK_MAP;
};

/**
 * Retorna o nome da rede ou mensagem de erro
 */
export const getNetworkName = (chainId: number | null): string => {
  if (chainId === null) return 'Não conectado';
  const network = NETWORK_MAP[chainId];
  if (network) return network.name;
  return `Rede não suportada (${chainId})`;
};

/**
 * Retorna o ícone da rede
 */
export const getNetworkIcon = (chainId: number | null): string => {
  if (chainId === null) return '○';
  const network = NETWORK_MAP[chainId];
  return network?.icon || '?';
};

/**
 * Verifica se a rede é testnet
 */
export const isTestnet = (chainId: number | null): boolean => {
  if (chainId === null) return false;
  const network = NETWORK_MAP[chainId];
  return network?.isTestnet || false;
};

/**
 * Retorna URL do explorer da rede
 */
export const getExplorerUrl = (chainId: number | null): string | null => {
  if (chainId === null) return null;
  const network = NETWORK_MAP[chainId];
  return network?.explorerUrl || null;
};

/**
 * Retorna todas as redes mainnet
 */
export const getMainnets = (): NetworkInfo[] => {
  return Object.values(NETWORK_MAP).filter(n => !n.isTestnet);
};

/**
 * Retorna todas as redes testnet
 */
export const getTestnets = (): NetworkInfo[] => {
  return Object.values(NETWORK_MAP).filter(n => n.isTestnet);
};

/**
 * Retorna todas as redes suportadas
 */
export const getAllNetworks = (): NetworkInfo[] => {
  return Object.values(NETWORK_MAP);
};

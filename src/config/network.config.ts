/**
 * Configuração centralizada de redes blockchain.
 * 
 * REDE ATIVA: Solana (mainnet-beta)
 * 
 * Preparado para suportar múltiplas redes no futuro.
 * Para adicionar uma nova rede, basta incluir uma entrada em SUPPORTED_NETWORKS
 * e atualizar ACTIVE_NETWORK_ID se necessário.
 */

export interface NetworkConfig {
  id: string;
  name: string;
  displayName: string;
  chain: 'solana' | 'evm'; // Tipo de blockchain
  rpcUrl: string;
  explorerUrl: string;
  explorerName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  isTestnet: boolean;
  icon: string; // Emoji ou identificador de ícone
}

export const SUPPORTED_NETWORKS: Record<string, NetworkConfig> = {
  solana: {
    id: 'solana',
    name: 'Solana',
    displayName: 'Solana',
    chain: 'solana',
    rpcUrl: import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef',
    explorerUrl: 'https://solscan.io',
    explorerName: 'Solscan',
    nativeCurrency: {
      name: 'SOL',
      symbol: 'SOL',
      decimals: 9,
    },
    isTestnet: false,
    icon: '◎',
  },
  // ── Redes futuras (descomente quando necessário) ──────────────
  // solanaDevnet: {
  //   id: 'solana-devnet',
  //   name: 'Solana Devnet',
  //   displayName: 'Solana Devnet',
  //   chain: 'solana',
  //   rpcUrl: 'https://api.devnet.solana.com',
  //   explorerUrl: 'https://solscan.io',
  //   explorerName: 'Solscan',
  //   nativeCurrency: { name: 'SOL', symbol: 'SOL', decimals: 9 },
  //   isTestnet: true,
  //   icon: '◎',
  // },
};

/** ID da rede ativa no momento */
export const ACTIVE_NETWORK_ID = 'solana';

/** Retorna a configuração da rede ativa */
export const getActiveNetwork = (): NetworkConfig => {
  return SUPPORTED_NETWORKS[ACTIVE_NETWORK_ID];
};

/** Retorna a URL do RPC da rede ativa */
export const getActiveRpcUrl = (): string => {
  return getActiveNetwork().rpcUrl;
};

/** Retorna a URL do explorer para um hash/endereço */
export const getExplorerUrl = (type: 'tx' | 'account' | 'token', value: string): string => {
  const network = getActiveNetwork();
  const cluster = network.isTestnet ? '?cluster=devnet' : '';
  return `${network.explorerUrl}/${type}/${value}${cluster}`;
};

/** Verifica se uma rede é suportada */
export const isNetworkSupported = (networkId: string): boolean => {
  return networkId in SUPPORTED_NETWORKS;
};

/** Retorna todas as redes suportadas */
export const getAllNetworks = (): NetworkConfig[] => {
  return Object.values(SUPPORTED_NETWORKS);
};

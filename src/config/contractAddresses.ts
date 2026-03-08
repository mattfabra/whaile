/**
 * Endereços de contratos — Solana
 * 
 * Preparado para receber program IDs da Solana quando os contratos forem deployados.
 */

export interface NetworkContracts {
  WhaileToken: string;
  WhaileFactory: string;
  WhaileRouter: string;
  WETH: string; // Mantido para compatibilidade, será Wrapped SOL
  LiquidityMining: string;
  WhaileStaking?: string;
  WhaileGovernor?: string;
  WhaileTimelock?: string;
}

// Solana usa "chainId" 0 como placeholder
export const CONTRACT_ADDRESSES: Record<number, NetworkContracts> = {
  0: {
    WhaileToken: '',
    WhaileFactory: '',
    WhaileRouter: '',
    WETH: 'So11111111111111111111111111111111111111112', // Wrapped SOL
    LiquidityMining: '',
    WhaileStaking: '',
    WhaileGovernor: '',
    WhaileTimelock: '',
  },
};

export function getContractAddresses(chainId: number): NetworkContracts | null {
  return CONTRACT_ADDRESSES[0] || null;
}

export function isContractDeployed(_chainId: number): boolean {
  const contracts = CONTRACT_ADDRESSES[0];
  if (!contracts) return false;
  return contracts.WhaileToken !== '';
}

export function isSupportedChain(_chainId: number): boolean {
  return true;
}

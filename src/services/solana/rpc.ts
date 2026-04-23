/**
 * Centralized Solana RPC utility.
 * Single source of truth — no silent fallback to api.mainnet-beta.solana.com (rate-limited / 403).
 */
import { Connection } from '@solana/web3.js';

const ENV_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL;

export function getSolanaRpcUrl(): string {
  if (!ENV_RPC_URL || typeof ENV_RPC_URL !== 'string' || !ENV_RPC_URL.startsWith('http')) {
    console.error('[Solana RPC] VITE_SOLANA_RPC_URL is missing or invalid. Configure a Helius (or equivalent) RPC URL.');
    throw new Error('Solana RPC URL não configurada. Defina VITE_SOLANA_RPC_URL.');
  }
  return ENV_RPC_URL;
}

let cachedConnection: Connection | null = null;

export function getSolanaConnection(): Connection {
  if (!cachedConnection) {
    cachedConnection = new Connection(getSolanaRpcUrl(), {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000,
    });
  }
  return cachedConnection;
}

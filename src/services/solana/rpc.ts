/**
 * Centralized Solana RPC utility.
 * Default routes through Supabase Edge Function `solana-rpc-proxy` so the
 * Helius API key is never exposed in the client bundle.
 * `VITE_SOLANA_RPC_URL` is honoured only as an override for local dev.
 */
import { Connection } from '@solana/web3.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const OVERRIDE_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL as string | undefined;

export function getSolanaRpcUrl(): string {
  // Override (dev only) — useful when a developer wants to point at a local validator.
  if (OVERRIDE_RPC_URL && OVERRIDE_RPC_URL.startsWith('http') && import.meta.env.DEV) {
    return OVERRIDE_RPC_URL;
  }
  if (!SUPABASE_URL) {
    throw new Error('VITE_SUPABASE_URL não configurada — proxy do RPC indisponível.');
  }
  return `${SUPABASE_URL}/functions/v1/solana-rpc-proxy`;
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

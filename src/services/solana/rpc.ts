/**
 * Centralized Solana RPC utility.
 * All client traffic routes through the Supabase Edge Function
 * `solana-rpc-proxy`, so the Helius API key is never present in the client
 * bundle. `VITE_SOLANA_RPC_URL` is honoured only in local dev (e.g. to point
 * at a local validator) and must never contain a provider API key.
 */
import { Connection } from '@solana/web3.js';

const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://ugbpfywxmeiiouwjoowz.supabase.co';
const OVERRIDE_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL as string | undefined;

export function getSolanaRpcUrl(): string {
  // Override (dev only) — useful when a developer wants to point at a local validator.
  if (
    import.meta.env.DEV &&
    OVERRIDE_RPC_URL &&
    OVERRIDE_RPC_URL.startsWith('http') &&
    !OVERRIDE_RPC_URL.includes('api-key=')
  ) {
    return OVERRIDE_RPC_URL;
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

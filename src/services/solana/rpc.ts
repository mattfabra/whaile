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
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  '';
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

/** Headers the edge proxy expects so anonymous internet scrapers are rejected. */
export function getSolanaRpcHttpHeaders(): Record<string, string> {
  if (!SUPABASE_ANON_KEY) return {};
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  };
}

let cachedConnection: Connection | null = null;

export function getSolanaConnection(): Connection {
  if (!cachedConnection) {
    cachedConnection = new Connection(getSolanaRpcUrl(), {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000,
      httpHeaders: getSolanaRpcHttpHeaders(),
    });
  }
  return cachedConnection;
}

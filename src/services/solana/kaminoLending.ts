/**
 * Kamino Finance Lending Service (Simple USDC)
 * Used by Renda Real / Moderado section.
 *
 * All calls to api.kamino.finance go through the `kamino-proxy` edge function
 * to bypass browser CORS restrictions.
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
// USDC reserve collateral mint (cToken) on Kamino main market.
// Holding this token in the wallet means the user has an active deposit position.
const KAMINO_USDC_COLLATERAL_MINT = 'B8V6WVjPxW1UGwVDfxH2d2r8SyT4cqn7dQRK6XneVa7D';
const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';

interface ProxyOpts {
  path: string;
  method?: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, string>;
  retries?: number;
}

async function callKaminoProxy<T>({ path, method = 'GET', body, query, retries = 2 }: ProxyOpts): Promise<T> {
  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/kamino-proxy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ path, method, body, query }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`Kamino proxy ${res.status}: ${text.slice(0, 200)}`);
      try { return JSON.parse(text) as T; } catch { return text as unknown as T; }
    } catch (e) {
      lastErr = e;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

/**
 * Get USDC reserve address from Kamino metrics API.
 */
async function getUsdcReserveAddress(): Promise<string> {
  try {
    const data = await callKaminoProxy<any[]>({
      path: `/kamino-market/${KAMINO_MAIN_MARKET}/reserves/metrics`,
    });
    if (!Array.isArray(data)) throw new Error('Unexpected response');

    const usdcReserve = data.find(
      (r: any) => (r?.liquidityTokenMint || r?.liquidity?.mintPubkey) === USDC_MINT,
    );
    if (!usdcReserve?.reserve) throw new Error('USDC reserve not found');
    return usdcReserve.reserve;
  } catch (e) {
    console.warn('[Kamino] Could not fetch USDC reserve address:', e);
    throw new Error('Não foi possível encontrar a reserva USDC no Kamino');
  }
}

/**
 * Build a deposit transaction for Kamino USDC lending via KTX API.
 */
export async function buildKaminoDepositTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const reserveAddress = await getUsdcReserveAddress();

  const data = await callKaminoProxy<any>({
    path: '/ktx/klend/deposit',
    method: 'POST',
    body: {
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: amountUsdc.toString(),
    },
  });

  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a withdraw transaction from Kamino USDC lending via KTX API.
 */
export async function buildKaminoWithdrawTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const reserveAddress = await getUsdcReserveAddress();

  const data = await callKaminoProxy<any>({
    path: '/ktx/klend/withdraw',
    method: 'POST',
    body: {
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: amountUsdc.toString(),
    },
  });

  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Get user's Kamino USDC lending position.
 *
 * Source of truth: on-chain SPL token balance of the USDC reserve collateral
 * mint (cToken). When the user deposits USDC into Kamino, they receive this
 * collateral token. Holding it = active position.
 *
 * The collateral token has a 1:1+ exchange rate to USDC (slowly grows as
 * interest accrues), so for display purposes we use the raw cToken UI amount
 * which is a close approximation of the redeemable USDC.
 */
export async function getKaminoBalance(walletAddress: string): Promise<number> {
  try {
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);
    const mint = new PublicKey(KAMINO_USDC_COLLATERAL_MINT);

    const res = await connection.getParsedTokenAccountsByOwner(owner, { mint });
    let total = 0;
    for (const acc of res.value) {
      const ui = acc.account.data?.parsed?.info?.tokenAmount?.uiAmount;
      if (typeof ui === 'number') total += ui;
    }
    return total;
  } catch (error) {
    console.warn('[Kamino] Failed to fetch on-chain collateral balance:', error);
    return 0;
  }
}


/**
 * Send and confirm a signed transaction.
 */
export async function sendKaminoTransaction(
  signedTx: VersionedTransaction,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  try {
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const rawTx = signedTx.serialize();
    const txSignature = await connection.sendRawTransaction(rawTx, {
      skipPreflight: false,
      maxRetries: 3,
    });
    await connection.confirmTransaction(txSignature, 'confirmed');
    return { success: true, txSignature };
  } catch (error: any) {
    console.error('[Kamino] Transaction error:', error);
    return { success: false, error: error.message || 'Erro na transação' };
  }
}

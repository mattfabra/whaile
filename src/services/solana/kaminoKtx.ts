/**
 * Kamino KTX client — calls the kamino-ktx edge function.
 * No dependency on the legacy `kamino-proxy` (deleted).
 *
 * The browser cannot reach api.kamino.finance directly (CORS), so the edge
 * function does it for us with retry/backoff and a 20s timeout per attempt.
 */
import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';

async function callKaminoKtx<T = any>(action: 'deposit' | 'withdraw' | 'obligation', payload: any, retries = 2): Promise<T> {
  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/kamino-ktx`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ action, ...payload }),
      });
      const text = await res.text();
      let data: any = null;
      try { data = JSON.parse(text); } catch { data = { raw: text }; }
      if (!res.ok) {
        const transient = !!data?.transient || res.status >= 500 || res.status === 408 || res.status === 429;
        const err: any = new Error(data?.error || `kamino-ktx ${res.status}`);
        err.transient = transient;
        if (!transient) throw err;
        lastErr = err;
        console.warn(`[KaminoKtx] ${action} transient attempt ${attempt + 1}:`, err.message);
      } else {
        return data as T;
      }
    } catch (e: any) {
      lastErr = e;
      if (e?.transient === false) throw e;
      console.warn(`[KaminoKtx] ${action} error attempt ${attempt + 1}:`, e?.message);
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastErr;
}

export async function fetchKaminoObligation(wallet: string): Promise<{ depositedUsdc: number }> {
  try {
    return await callKaminoKtx('obligation', { wallet });
  } catch (e) {
    console.warn('[KaminoKtx] obligation failed:', (e as Error).message);
    return { depositedUsdc: 0 };
  }
}

export async function buildKaminoDeposit(wallet: PublicKey, amountUsdc: number): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('deposit', {
    wallet: wallet.toBase58(),
    amountUsdc: amountUsdc.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function buildKaminoWithdraw(
  wallet: PublicKey,
  amountUsdc: number | 'all',
): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('withdraw', {
    wallet: wallet.toBase58(),
    amountUsdc: amountUsdc === 'all' ? 'all' : amountUsdc.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function sendSignedTx(
  signed: VersionedTransaction,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  try {
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const raw = signed.serialize();
    const sig = await connection.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
    await connection.confirmTransaction(sig, 'confirmed');
    return { success: true, txSignature: sig };
  } catch (e: any) {
    console.error('[KaminoKtx] send error:', e);
    return { success: false, error: e?.message || 'Erro ao enviar transação' };
  }
}

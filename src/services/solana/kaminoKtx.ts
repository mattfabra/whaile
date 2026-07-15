/**
 * Kamino KTX client — calls the kamino-ktx edge function.
 * Supports multi-token (USDC, USDT, SOL) deposit/withdraw/obligation.
 */
import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';
import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';
const SOLANA_RPC_URL =
  import.meta.env.VITE_SOLANA_RPC_URL ||
  'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';

const MUTATING_ACTIONS = new Set(['deposit', 'withdraw', 'borrow', 'repay']);

async function getAccessToken(): Promise<string | undefined> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token;
  } catch {
    return undefined;
  }
}

async function callKaminoKtx<T = any>(
  action: 'deposit' | 'withdraw' | 'borrow' | 'repay' | 'obligation',
  payload: any,
  retries = 2,
): Promise<T> {
  const accessToken = await getAccessToken();
  if (MUTATING_ACTIONS.has(action) && !accessToken) {
    const err: any = new Error('Sessão expirada. Faça login novamente para continuar.');
    err.transient = false;
    throw err;
  }
  const bearer = accessToken ?? SUPABASE_ANON_KEY;

  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/kamino-ktx`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${bearer}`,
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

export interface KaminoObRow { token: string; mint: string; amount: number; valueUsd: number }
export interface KaminoObligation {
  deposits: KaminoObRow[];
  borrows: KaminoObRow[];
  collateralValueUsd: number;
  borrowedValueUsd: number;
  weightedLiqLtv: number;
  /** null when there are no active borrows */
  healthFactor: number | null;
  depositedUsdc: number; // legacy compat
}

export async function fetchKaminoObligation(wallet: string): Promise<KaminoObligation> {
  try {
    const data = await callKaminoKtx<any>('obligation', { wallet });
    return {
      deposits: Array.isArray(data?.deposits) ? data.deposits : [],
      borrows: Array.isArray(data?.borrows) ? data.borrows : [],
      collateralValueUsd: Number(data?.collateralValueUsd || 0),
      borrowedValueUsd: Number(data?.borrowedValueUsd || 0),
      weightedLiqLtv: Number(data?.weightedLiqLtv || 0),
      healthFactor: data?.healthFactor == null ? null : Number(data.healthFactor),
      depositedUsdc: Number(data?.depositedUsdc || 0),
    };
  } catch (e) {
    console.warn('[KaminoKtx] obligation failed:', (e as Error).message);
    return {
      deposits: [], borrows: [], collateralValueUsd: 0, borrowedValueUsd: 0,
      weightedLiqLtv: 0, healthFactor: null, depositedUsdc: 0,
    };
  }
}


export async function buildKaminoDeposit(
  wallet: PublicKey,
  amount: number,
  token: string = 'USDC',
): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('deposit', {
    wallet: wallet.toBase58(),
    token,
    amount: amount.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function buildKaminoWithdraw(
  wallet: PublicKey,
  amount: number | 'all',
  token: string = 'USDC',
): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('withdraw', {
    wallet: wallet.toBase58(),
    token,
    amount: amount === 'all' ? 'all' : amount.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function buildKaminoBorrow(
  wallet: PublicKey,
  amount: number,
  token: string,
): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('borrow', {
    wallet: wallet.toBase58(),
    token,
    amount: amount.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function buildKaminoRepay(
  wallet: PublicKey,
  amount: number | 'all',
  token: string,
): Promise<VersionedTransaction> {
  const data = await callKaminoKtx<{ transaction: string }>('repay', {
    wallet: wallet.toBase58(),
    token,
    amount: amount === 'all' ? 'all' : amount.toString(),
  });
  return VersionedTransaction.deserialize(Buffer.from(data.transaction, 'base64'));
}

export async function sendSignedTx(
  signed: VersionedTransaction,
  onSignature?: (sig: string) => void,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  let sig: string | undefined;
  try {
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const raw = signed.serialize();
    sig = await connection.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
    // Notify caller immediately so UI can release "Processando" state.
    try { onSignature?.(sig); } catch (_) { /* ignore */ }
    const confirmation = await Promise.race([
      connection.confirmTransaction(sig, 'confirmed'),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('CONFIRM_TIMEOUT')), 30_000)),
    ]);
    if ((confirmation as any)?.value?.err) {
      return { success: false, error: 'Transação falhou na rede.', txSignature: sig };
    }
    return { success: true, txSignature: sig };
  } catch (e: any) {
    console.error('[KaminoKtx] send error:', e);
    const msg = String(e?.message || '');
    if (sig && msg.includes('CONFIRM_TIMEOUT')) {
      try {
        const { value } = await new Connection(SOLANA_RPC_URL, 'confirmed').getSignatureStatuses([sig]);
        const status = value?.[0];
        if (status?.err) return { success: false, error: 'Transação falhou na rede.', txSignature: sig };
        if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
          return { success: true, txSignature: sig };
        }
      } catch (_) { /* ignore final status check */ }
      return { success: false, error: `Transação enviada mas não confirmada em 30s. Verifique no Solscan: https://solscan.io/tx/${sig}`, txSignature: sig };
    }
    if (msg.includes('custom program error: 0x1') && msg.includes('TokenkegQ')) {
      return { success: false, error: 'Saldo insuficiente do token na sua carteira para esta operação.', txSignature: sig };
    }
    if (msg.includes('DepositLimitExceeded') || msg.includes('custom program error: 0x17ca') || msg.includes('deposit limit')) {
      return {
        success: false,
        error: 'Esta rota Kamino está temporariamente indisponível porque a reserva atingiu o limite de depósito. Tente novamente mais tarde.',
        txSignature: sig,
      };
    }
    // If signature was already broadcast, surface it as success so the user
    // gets a Solscan link instead of a confusing failure.
    if (sig) return { success: true, txSignature: sig };
    return { success: false, error: e?.message || 'Erro ao enviar transação' };
  }
}

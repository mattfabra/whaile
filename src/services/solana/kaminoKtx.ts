/**
 * Kamino KTX client — calls the kamino-ktx edge function.
 * Supports multi-token (USDC, USDT, SOL) deposit/withdraw/obligation.
 */
import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';
import { supabase } from '@/integrations/supabase/client';
import { getSolanaRpcUrl } from './rpc';
import { ensureSupabaseUser } from '@/lib/auth/ensureSupabaseProfile';
import { registerActiveWallet } from '@/lib/wallet/registerActiveWallet';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';
const SOLANA_RPC_URL =
  getSolanaRpcUrl();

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
  let accessToken = await getAccessToken();

  // Operações que movimentam dinheiro precisam de sessão e da carteira ativa
  // vinculada à conta. Em aplicativos como a Phantom a carteira é outra, então
  // garantimos o vínculo aqui antes de enviar a operação.
  if (MUTATING_ACTIONS.has(action)) {
    try {
      const user = await ensureSupabaseUser();
      if (!accessToken) accessToken = await getAccessToken();
      if (user?.id && payload?.wallet) {
        const linked = await registerActiveWallet(user.id, String(payload.wallet));
        if (!linked) {
          const err: any = new Error('Não conseguimos vincular a carteira Phantom à sua conta. Reconecte a carteira e tente novamente.');
          err.transient = false;
          throw err;
        }
      }
    } catch (error: any) {
      if (error?.transient === false) throw error;
    }

    if (!accessToken) {
      const err: any = new Error('Sessão expirada. Faça login novamente para continuar.');
      err.transient = false;
      throw err;
    }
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
  /** false quando a leitura falhou (não confundir com "sem posição"). */
  ok: boolean;
}

/**
 * Aguarda a confirmação real da transação na rede.
 * 'confirmed' = entrou e deu certo, 'failed' = entrou e falhou,
 * 'missing' = nunca entrou na rede (expirou/foi descartada).
 */
async function waitForOnchainConfirmation(
  signature: string,
  timeoutMs: number,
  rebroadcast?: () => Promise<unknown>,
): Promise<'confirmed' | 'failed' | 'missing'> {
  const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
  const deadline = Date.now() + timeoutMs;
  let lastSend = Date.now();
  while (Date.now() < deadline) {
    // Reenvio contínuo a cada 1,5s até confirmar: a mesma transação assinada,
    // então não há risco de duplicidade (a rede aceita só uma vez).
    if (rebroadcast && Date.now() - lastSend >= 1500) {
      lastSend = Date.now();
      rebroadcast().catch(() => {});
    }
    try {
      const { value } = await connection.getSignatureStatuses([signature], {
        searchTransactionHistory: true,
      });
      const status = value?.[0];
      if (status?.err) return 'failed';
      if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
        return 'confirmed';
      }
    } catch (_) { /* tenta de novo */ }
    await new Promise((r) => setTimeout(r, rebroadcast ? 750 : 1200));
  }
  return 'missing';
}


/**
 * Cache curto + dedupe da leitura de posição.
 *
 * Vários blocos da tela (posições, empréstimos, carteira, Whaile) pediam a
 * mesma leitura ao mesmo tempo, gerando dezenas de chamadas por segundo. Aqui
 * existe UMA leitura por carteira a cada 20 segundos, compartilhada por todos.
 */
const OBLIGATION_TTL_MS = 20_000;
const obligationCache = new Map<string, { at: number; value: KaminoObligation }>();
const obligationInflight = new Map<string, Promise<KaminoObligation>>();

export async function fetchKaminoObligation(wallet: string, forceFresh = false): Promise<KaminoObligation> {
  if (!forceFresh) {
    const cached = obligationCache.get(wallet);
    if (cached && Date.now() - cached.at < OBLIGATION_TTL_MS) return cached.value;
    const running = obligationInflight.get(wallet);
    if (running) return running;
  }

  const promise = fetchKaminoObligationRaw(wallet)
    .then((value) => {
      // Só guardamos leituras boas: uma falha não pode virar "sem posição".
      if (value.ok) obligationCache.set(wallet, { at: Date.now(), value });
      return value;
    })
    .finally(() => { if (obligationInflight.get(wallet) === promise) obligationInflight.delete(wallet); });

  obligationInflight.set(wallet, promise);
  return promise;
}

/** Descarta o cache após uma operação, para a tela refletir o novo saldo. */
export function invalidateKaminoObligation(wallet?: string) {
  if (wallet) { obligationCache.delete(wallet); obligationInflight.delete(wallet); }
  else { obligationCache.clear(); obligationInflight.clear(); }
}

if (typeof window !== 'undefined') {
  window.addEventListener('portfolio-updated', () => invalidateKaminoObligation());
}

async function fetchKaminoObligationRaw(wallet: string): Promise<KaminoObligation> {
  try {
    const data = await callKaminoKtx<any>('obligation', { wallet }, 1);
    return {
      deposits: Array.isArray(data?.deposits) ? data.deposits : [],
      borrows: Array.isArray(data?.borrows) ? data.borrows : [],
      collateralValueUsd: Number(data?.collateralValueUsd || 0),
      borrowedValueUsd: Number(data?.borrowedValueUsd || 0),
      weightedLiqLtv: Number(data?.weightedLiqLtv || 0),
      healthFactor: data?.healthFactor == null ? null : Number(data.healthFactor),
      depositedUsdc: Number(data?.depositedUsdc || 0),
      ok: true,
    };
  } catch (e) {
    console.warn('[KaminoKtx] obligation failed:', (e as Error).message);
    return {
      deposits: [], borrows: [], collateralValueUsd: 0, borrowedValueUsd: 0,
      weightedLiqLtv: 0, healthFactor: null, depositedUsdc: 0, ok: false,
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
    // Confirmação por consulta direta ao status: responde assim que a rede
    // confirma (normalmente poucos segundos), em vez de esperar websocket.
    const resend = () => connection.sendRawTransaction(raw, { skipPreflight: true, maxRetries: 0 });
    const status = await waitForOnchainConfirmation(sig, 45_000, resend);
    if (status === 'confirmed') return { success: true, txSignature: sig };
    if (status === 'failed') {
      return { success: false, error: 'A transação foi rejeitada pela rede. Nada saiu da sua carteira.', txSignature: sig };
    }
    return {
      success: false,
      error: `A transação não foi confirmada pela rede. Nada saiu da sua carteira. Comprovante: https://solscan.io/tx/${sig}`,
      txSignature: sig,
    };
  } catch (e: any) {
    console.error('[KaminoKtx] send error:', e);
    const msg = String(e?.message || '');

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
    // A assinatura existir NÃO significa que a transação entrou na rede.
    // Só declaramos sucesso após confirmação on-chain.
    if (sig) {
      const confirmed = await waitForOnchainConfirmation(sig, 45_000);
      if (confirmed === 'confirmed') return { success: true, txSignature: sig };
      if (confirmed === 'failed') {
        return { success: false, error: 'A transação foi rejeitada pela rede. Nada saiu da sua carteira.', txSignature: sig };
      }
      return {
        success: false,
        error: `A transação não entrou na rede (expirou antes de ser processada). Nada saiu da sua carteira. Tente novamente. Comprovante: https://solscan.io/tx/${sig}`,
        txSignature: sig,
      };
    }
    return { success: false, error: e?.message || 'Erro ao enviar transação' };

  }
}

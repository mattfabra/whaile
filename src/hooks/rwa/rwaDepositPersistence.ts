/**
 * rwaDepositPersistence — gravação resiliente do comprovante de aporte.
 *
 * Ordem: (1) registro local imediato, (2) insert no banco, (3) fila de
 * reenvio se o insert falhar (sessão expirada, RLS, rede). A fila é
 * drenada na próxima carga do app com sessão válida.
 */
import { supabase } from '@/integrations/supabase/client';
import {
  recordRwaDeposit,
  queueRwaInsert,
  readRwaInsertQueue,
  writeRwaInsertQueue,
  type QueuedRwaInsert,
} from './rwaCostBasis';

export interface RwaDepositRecord {
  wallet: string;
  asset: string;
  amountUsdc: number;
  amountBrl: number | null;
  tokenQty: number;
  txHash?: string | null;
}

/** Grava o aporte local + banco. Nunca lança. */
export async function persistRwaDeposit(rec: RwaDepositRecord): Promise<void> {
  const createdAt = new Date().toISOString();

  // 1) Local primeiro — o card nunca fica sem custo mesmo se o banco falhar.
  recordRwaDeposit(rec.wallet, rec.asset, {
    at: createdAt,
    usd: rec.amountUsdc,
    brl: rec.amountBrl,
    qty: rec.tokenQty,
    tx: rec.txHash ?? null,
  });

  const row: QueuedRwaInsert = {
    wallet_address: rec.wallet,
    asset: rec.asset,
    amount_usdc: rec.amountUsdc,
    amount_brl: rec.amountBrl,
    amount_usdy: rec.tokenQty,
    tx_hash: rec.txHash ?? null,
    created_at: createdAt,
  };

  // 2) Banco.
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) {
      console.warn('[rwaDeposit] sem sessão Supabase no momento do aporte — enfileirando', rec.asset);
      queueRwaInsert(row);
      return;
    }
    const { error } = await supabase.from('rwa_investments' as any).insert(row).select();
    if (error) {
      console.error('[rwaDeposit] FALHA insert rwa_investments:', {
        asset: rec.asset,
        code: (error as any)?.code,
        message: error.message,
        details: (error as any)?.details,
        hint: (error as any)?.hint,
      });
      queueRwaInsert(row);
      return;
    }
    console.log('[rwaDeposit] insert ok', rec.asset, rec.amountUsdc);
  } catch (e: any) {
    console.error('[rwaDeposit] exceção ao gravar aporte:', e?.message || e);
    queueRwaInsert(row);
  }
}

/** Reenvia aportes pendentes. Chamar quando houver sessão + carteira. */
export async function flushRwaInsertQueue(wallet?: string | null): Promise<void> {
  const queue = readRwaInsertQueue();
  if (queue.length === 0) return;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) return;

  const remaining: QueuedRwaInsert[] = [];
  for (const row of queue) {
    if (wallet && row.wallet_address.toLowerCase() !== wallet.toLowerCase()) {
      remaining.push(row);
      continue;
    }
    const { error } = await supabase.from('rwa_investments' as any).insert(row);
    if (error) {
      console.warn('[rwaDeposit] reenvio falhou, mantendo na fila:', error.message);
      remaining.push(row);
    } else {
      console.log('[rwaDeposit] reenvio ok:', row.asset, row.amount_usdc);
    }
  }
  writeRwaInsertQueue(remaining);
}

import { supabase } from '@/integrations/supabase/client';
import { getSolanaConnection } from '@/services/solana/rpc';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { getXStockBySymbol } from '@/config/xstocks';
import type { ReferenceLedger, ReferenceSwap } from './portfolioReference';

const requests = new Map<string, { at: number; promise: Promise<ReferenceSwap[]> }>();
function identity(symbol: string | null): string | undefined {
  if (!symbol) return;
  if (symbol.toUpperCase() === 'SOL') return 'native:SOL';
  return getXStockBySymbol(symbol)?.mint || SOLANA_KNOWN_TOKENS.find(t => t.symbol.toUpperCase() === symbol.toUpperCase())?.address;
}
/** Read-only, owner-scoped reconstruction. Never changes receipts or transaction execution. */
export function readInternalSwaps(userId: string, wallet: string, ledger: ReferenceLedger, refreshKey: number): Promise<ReferenceSwap[]> {
  const key = `${userId}:${wallet}:${refreshKey}:${ledger.startedAt}`;
  const existing = requests.get(key);
  if (existing && Date.now() - existing.at < 60_000) return existing.promise;
  const promise = (async () => {
    const result: ReferenceSwap[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await supabase.from('transactions')
        .select('tx_hash,created_at,from_asset,to_asset,from_amount,to_amount')
        .eq('user_id', userId).eq('transaction_type', 'swap').eq('status', 'confirmed')
        .gte('created_at', ledger.startedAt).order('created_at', { ascending: true }).order('id', { ascending: true }).range(offset, offset + 99);
      if (error) return [];
      for (const row of data || []) {
      if (!row.tx_hash || !row.created_at || ledger.processed.includes(row.tx_hash)) continue;
      const fromId = identity(row.from_asset), toId = identity(row.to_asset);
      if (!fromId || !toId || row.from_amount === null || row.to_amount === null || !(row.from_amount > 0) || !(row.to_amount > 0)) continue;
      // Database history is per user, not per wallet. Validate the actual signer.
      const tx = await getSolanaConnection().getParsedTransaction(row.tx_hash, { maxSupportedTransactionVersion: 0 }).catch(() => null);
      if (!tx || tx.meta?.err || !tx.transaction.message.accountKeys.some(k => k.signer && k.pubkey.toBase58() === wallet)) continue;
      result.push({ signature: row.tx_hash, at: row.created_at, fromId, toId, fromAmount: row.from_amount, toAmount: row.to_amount });
      }
      if (!data || data.length < 100) break;
    }
    return result;
  })();
  if (requests.size > 8) requests.clear();
  requests.set(key, { at: Date.now(), promise });
  return promise;
}
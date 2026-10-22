import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { invalidateTokenAccountCache } from '@/services/solana/rpcCache';
import { clearPendingJlp, executeKaminoJlp, pendingJlp, readKaminoJlp, reconcileJlp, type JlpAction } from '@/services/solana/kaminoJlp';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';
import { emitOperationReceipt } from '@/utils/operationReceipt';

const finalizing = new Set<string>();
export function useKaminoJlp({ receipt = true }: { receipt?: boolean } = {}) {
  const { address, refreshBalance } = useUnifiedWallet();
  const currentWallet = useRef(address);
  currentWallet.current = address;
  const { signVersionedTx, wallets, walletsReady } = useSolanaSign();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(() => address ? pendingJlp(address) : null);
  const query = useQuery({ queryKey: [KAMINO_JLP.key, address], queryFn: () => { if (!address) throw new Error('Carteira não conectada.'); return readKaminoJlp(address); }, enabled: Boolean(address), staleTime: 30000, retry: 1, refetchInterval: 60000 });
  const refresh = useCallback(async () => { await queryClient.invalidateQueries({ queryKey: [KAMINO_JLP.key, address] }); }, [queryClient, address]);
  const settle = useCallback(async (result: Awaited<ReturnType<typeof reconcileJlp>>, wallet: string) => {
    if (!result.pending || result.state === 'pending' || finalizing.has(result.pending.signature)) return false;
    finalizing.add(result.pending.signature);
    try {
      if (result.state === 'confirmed') {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error('Transação confirmada. Entre para registrar o histórico; não repita.');
        const { data: recorded, error: lookupError } = await supabase.from('transactions').select('id').eq('tx_hash', result.pending.signature).eq('user_id', auth.user.id).limit(1);
        if (lookupError) throw new Error('Transação confirmada. Histórico indisponível; não repita.');
        if (!recorded?.length) {
          const { error: writeError } = await supabase.from('transactions').insert({ user_id: auth.user.id, tx_hash: result.pending.signature, transaction_type: result.pending.action === 'deposit' ? 'deposit' : 'withdraw', status: 'confirmed', from_asset: 'USDC', to_asset: 'USDC', from_amount: result.pending.action === 'deposit' ? Number(result.pending.amount) / 1e6 : null, metadata: { productKey: KAMINO_JLP.key, protocol: 'Kamino Lend', market: KAMINO_JLP.market, reserve: KAMINO_JLP.reserve, obligation: result.pending.obligation, obligationId: KAMINO_JLP.id, assetMint: KAMINO_JLP.asset, wallet_address: wallet, action: result.pending.action, requestedUsdc: Number(result.pending.amount) / 1e6, actualOutputAvailable: false } });
          if (writeError) throw new Error('Transação confirmada. Registro pendente; não repita.');
        }
      }
      clearPendingJlp(wallet); setPending(null); invalidateTokenAccountCache(wallet);
      await refresh(); await refreshBalance();
      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { source: KAMINO_JLP.key } }));
      if (result.state !== 'confirmed') throw new Error(result.state === 'failed' ? 'Transação falhou na rede. Posição conferida novamente.' : 'Transação expirou sem confirmação. Posição conferida novamente.');
      // One receipt owner: the hook handles manual, chat handoff and later reconciliation alike.
      if (receipt) emitOperationReceipt({ kind: result.pending.action === 'deposit' ? 'emprestar' : 'resgatar', detail: 'Kamino USDC, mercado JLP', txSignature: result.pending.signature });
      return true;
    } finally { finalizing.delete(result.pending.signature); }
  }, [receipt, refresh, refreshBalance]);
  useEffect(() => {
    const sync = () => setPending(address ? pendingJlp(address) : null);
    sync(); setError(null); window.addEventListener('kamino-jlp-pending', sync); window.addEventListener('storage', sync);
    return () => { window.removeEventListener('kamino-jlp-pending', sync); window.removeEventListener('storage', sync); };
  }, [address]);
  const reconcile = useCallback(async () => {
    if (!address) return; setBusy(true); setError(null);
    try { await settle(await reconcileJlp(address), address); } catch (e) { setError(e instanceof Error ? e.message : 'Confirmação indisponível.'); }
    finally { setPending(pendingJlp(address)); setBusy(false); }
  }, [address, settle]);
  const execute = useCallback(async (action: JlpAction, amount: string) => {
    if (!address || !walletsReady || !wallets.some(w => w.address === address)) return { success: false, error: 'Conecte a carteira desta posição.' };
    const wallet = address; setBusy(true); setError(null);
    try { const result = await executeKaminoJlp(wallet, action, amount, tx => { if (currentWallet.current !== wallet) throw new Error('Carteira mudou. Revise novamente antes de assinar.'); return signVersionedTx(tx, wallet); }); const success = await settle(result, wallet); return { success, pending: !success, txSignature: result.pending?.signature }; }
    catch (e) { const message = e instanceof Error ? e.message : 'Falha na operação Kamino JLP.'; setError(message); return { success: false, pending: Boolean(pendingJlp(wallet)), error: message }; }
    finally { setPending(pendingJlp(wallet)); setBusy(false); }
  }, [address, walletsReady, wallets, signVersionedTx, settle]);
  return { address, position: query.data, loading: query.isLoading, readError: query.error, stale: query.isError, busy, pending, error, refresh, reconcile, execute };
}
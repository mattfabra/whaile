import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign, type SolanaSignOptions } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { invalidateTokenAccountCache } from '@/services/solana/rpcCache';
import { clearPendingEarn, executeJupiterEarn, pendingEarn, readJupiterEarn, reconcileEarn, type EarnAction } from '@/services/solana/jupiterEarn';
import { JUPITER_EARN } from '@/services/solana/jupiterEarnRules';

const finalizing = new Set<string>();
export function useJupiterEarn(signOptions?: SolanaSignOptions) {
  const { address, refreshBalance } = useUnifiedWallet();
  const { signVersionedTx, wallets, walletsReady } = useSolanaSign(signOptions);
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(() => address ? pendingEarn(address) : null);
  const query = useQuery({ queryKey: [JUPITER_EARN.key, address], queryFn: () => {
    if (!address) throw new Error('Carteira não conectada.');
    return readJupiterEarn(address);
  }, enabled: Boolean(address), staleTime: 30000, retry: 1, refetchInterval: 60000 });

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: [JUPITER_EARN.key, address] });
  }, [queryClient, address]);

  const settle = useCallback(async (result: Awaited<ReturnType<typeof reconcileEarn>>, wallet: string) => {
    if (!result.pending || result.state === 'pending') return false;
    if (result.state === 'confirmed') {
      if (finalizing.has(result.pending.signature)) return false;
      finalizing.add(result.pending.signature);
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error('Transação confirmada. Entre na sua conta para registrar o histórico.');
        const { data: recorded, error: lookupError } = await supabase.from('transactions').select('id').eq('tx_hash', result.pending.signature).eq('user_id', auth.user.id).limit(1);
        if (lookupError) throw new Error('Transação confirmada. O histórico está indisponível; não repita a operação.');
        if (!recorded?.length) {
          const deposit = result.pending.action === 'deposit';
          const { error: writeError } = await supabase.from('transactions').insert({
            user_id: auth.user.id, tx_hash: result.pending.signature, transaction_type: deposit ? 'deposit' : 'withdraw', status: 'confirmed',
            from_asset: deposit ? 'USDC' : 'jlUSDC', to_asset: deposit ? 'jlUSDC' : 'USDC',
            from_amount: deposit ? Number(result.pending.amount) / 1e6 : null,
            to_amount: null,
            metadata: { productKey: JUPITER_EARN.key, protocol: 'Jupiter Lend', market: 'main', wallet_address: wallet, assetMint: JUPITER_EARN.asset, receiptMint: JUPITER_EARN.receipt, action: result.pending.action, requestedUsdc: Number(result.pending.amount) / 1e6, actualOutputAvailable: false },
          });
          if (writeError) throw new Error('Transação confirmada. Falta registrar o histórico; não repita a operação.');
        }
      } finally { finalizing.delete(result.pending.signature); }
    }
    clearPendingEarn(wallet);
    setPending(null);
    invalidateTokenAccountCache(wallet);
    await refresh();
    await refreshBalance();
    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { source: JUPITER_EARN.key } }));
    if (result.state !== 'confirmed') throw new Error(result.state === 'failed' ? 'Transação falhou na rede. Posição conferida novamente.' : 'Transação expirou sem confirmação. Posição conferida novamente.');
    return true;
  }, [refresh, refreshBalance]);

  useEffect(() => {
    const sync = () => setPending(address ? pendingEarn(address) : null);
    sync();
    setError(null);
    window.addEventListener('jupiter-earn-pending', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('jupiter-earn-pending', sync); window.removeEventListener('storage', sync); };
  }, [address]);

  const reconcile = useCallback(async () => {
    if (!address) return;
    setBusy(true); setError(null);
    try { await settle(await reconcileEarn(address), address); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível conferir a confirmação.'); }
    finally { setPending(pendingEarn(address)); setBusy(false); }
  }, [address, settle]);

  const execute = useCallback(async (action: EarnAction, amount: string, onSignature?: (s: string) => void) => {
    if (!address || !walletsReady || !wallets.some(w => w.address === address)) return { success: false, error: 'Conecte a carteira correspondente à posição.' };
    setBusy(true); setError(null);
    const wallet = address;
    try {
      const result = await executeJupiterEarn(wallet, action, amount, tx => signVersionedTx(tx, wallet), onSignature);
      const success = await settle(result, wallet);
      return { success, pending: !success, txSignature: result.pending?.signature, error: success ? undefined : 'Operação enviada. Aguarde a confirmação antes de repetir.' };
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Falha na operação Jupiter.';
      setError(message);
      return { success: false, pending: Boolean(pendingEarn(wallet)), error: message };
    } finally { setPending(pendingEarn(wallet)); setBusy(false); }
  }, [address, walletsReady, wallets, signVersionedTx, settle]);

  return { address, position: query.data, loading: query.isLoading, readError: query.error, stale: query.isError, busy, pending, error, refresh, reconcile, execute };
}
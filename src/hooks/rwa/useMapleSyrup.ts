/**
 * useMapleSyrup — "Crédito Privado Americano" (Produto 2 / Renda Real)
 *
 * Fonte de saldo: token SPL syrupUSDC na wallet do usuário (on-chain).
 * Fallback: soma de rwa_investments.amount_usdc onde asset='MAPLE-SYRUPUSDC'.
 *
 * Depósito: swap USDC syrupUSDC via Jupiter (mint validado:
 *   AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj).
 * Resgate: swap syrupUSDC USDC do saldo total.
 */
import { useCallback, useEffect, useState } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign, type SolanaSignOptions } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { usdToBrlNow } from '@/services/exchange/costBasis';
import { jupiterService } from '@/services/solana/jupiterService';
import { getTokenAccountsByOwnerCached, invalidateTokenAccountCache } from '@/services/solana/rpcCache';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import type { UseRwaProduct } from './useKaminoUsdc';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { uiT } from '@/lib/i18n/messages';
import { resolveRwaPosition, clearLocalRwaDeposits } from './rwaCostBasis';
import { persistRwaDeposit, flushRwaInsertQueue } from './rwaDepositPersistence';
import {
  getCachedRwaBalance,
  setCachedRwaBalance,
  clearCachedRwaBalance,
  emitRwaBalanceChanged,
  subscribeRwaBalanceChanged,
  markRwaRedeemed,
  clearRwaRedeemGuard,
  guardOnchainAfterRedeem,
  isRwaRedeemGuardActive,
} from './rwaBalanceCache';


const SYRUP_MINT = 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj';
const ASSET = 'MAPLE-SYRUPUSDC';

/** Returns the on-chain syrupUSDC balance or `null` on RPC error (so callers
 *  can distinguish a real empty wallet from a transient failure). */
async function fetchSyrupBalance(wallet: string): Promise<number | null> {
  try {
    const raw = await getTokenAccountsByOwnerCached(wallet, SYRUP_MINT);
    // Ignora saldo fantasma logo após um resgate (RPC ainda não indexou).
    return guardOnchainAfterRedeem(wallet, ASSET, raw);
  } catch (e) {
    console.warn('[useMapleSyrup] on-chain balance error:', e);
    return null;
  }
}

export const useMapleSyrup = (signOptions?: SolanaSignOptions): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign(signOptions);
  const apy = useLiveApyRates().rwa.mapleSyrup;
  // Seed from cross-instance cache so newly mounted components don't start
  // at 0 and stay at 0 when their first refresh hits a transient error.
  const [balance, setBalance] = useState(() => getCachedRwaBalance(address, ASSET));
  const [earningsUsd, setEarningsUsd] = useState(0);
  const [currentValueUsd, setCurrentValueUsd] = useState(0);
  const [variationUsd, setVariationUsd] = useState(0);
  /** Valor investido em BRL congelado na data dos aportes (null = converter ao vivo) */
  const [investedBrl, setInvestedBrl] = useState<number | null>(null);
  /** true quando a data/custo vieram do preço observado (posição sem comprovante) */
  const [approximate, setApproximate] = useState(false);
  const [firstDepositAt, setFirstDepositAt] = useState<string | null>(null);
  const [status, setStatus] = useState<UseRwaProduct['status']>('idle');
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  // If address arrives after mount, rehydrate from cache.
  useEffect(() => {
    if (address) {
      const cached = getCachedRwaBalance(address, ASSET);
      if (cached > 0) setBalance((prev) => (prev > 0 ? prev : cached));
    }
  }, [address]);

  const refresh = useCallback(async () => {
    if (!address) { setHasLoaded(true); return; }
    setStatus((s) => (s === 'idle' || s === 'success' || s === 'error' ? 'loading' : s));
    void flushRwaInsertQueue(address);
    const [onchain, dbRows] = await Promise.all([
      fetchSyrupBalance(address),
      supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, amount_usdy, amount_brl, created_at')
        .eq('wallet_address', address)
        .eq('asset', ASSET)
        .order('created_at', { ascending: true }),
    ]);
    const rows = (!dbRows.error && Array.isArray(dbRows.data) ? dbRows.data : []) as any[];

    const resolved = await resolveRwaPosition({
      wallet: address,
      asset: ASSET,
      symbol: 'SYRUPUSDC',
      dbRows: rows,
      onchainQty: onchain,
    });

    const cached = getCachedRwaBalance(address, ASSET);
    const onchainErrored = onchain === null;
    // Principal: banco > registro local > preço observado. Só cai para o
    // cache quando não temos nenhuma origem de custo (falha transitória).
    let finalBal = resolved.principalUsd;
    if (finalBal <= 0) finalBal = onchainErrored ? cached : (resolved.marketUsd > 0 ? resolved.marketUsd : cached);

    console.log('[useMapleSyrup] refresh', {
      wallet: address, onchain, rows: rows.length, principal: resolved.principalUsd,
      market: resolved.marketUsd, variation: resolved.variationUsd, firstAt: resolved.firstAt,
    });

    if (isRwaRedeemGuardActive(address, ASSET)) finalBal = 0;

    if (!onchainErrored && (onchain ?? 0) <= 1e-6 && finalBal > 0) {
      finalBal = 0;
      clearCachedRwaBalance(address, ASSET);
      clearLocalRwaDeposits(address, ASSET);
    }

    setBalance(finalBal);
    if (finalBal > 0) setCachedRwaBalance(address, ASSET, finalBal);
    if (finalBal <= 0) { setCurrentValueUsd(0); setVariationUsd(0); setEarningsUsd(0); setInvestedBrl(null); }
    setInvestedBrl(resolved.investedBrl);
    setFirstDepositAt(resolved.firstAt);
    setApproximate(resolved.approximate);
    if (!resolved.priceUnavailable) {
      setCurrentValueUsd(resolved.marketUsd > 0 ? resolved.marketUsd : finalBal);
      setVariationUsd(resolved.variationUsd);
      setEarningsUsd(Math.max(0, resolved.variationUsd));
    }
    setStatus('idle');
    setHasLoaded(true);
  }, [address]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => subscribeToPortfolioUpdate(() => refresh()), [refresh]);
  useEffect(
    () => subscribeRwaBalanceChanged(ASSET, ({ wallet, balance }) => {
      if (wallet.toLowerCase() !== (address || '').toLowerCase()) return;
      setBalance(balance);
      if (balance === 0) setFirstDepositAt(null);
    }),
    [address],
  );


  const deposit = useCallback(
    async (amountUsdc: number, onSignatureSent?: (sig: string) => void) => {
      if (!address) return { success: false, error: uiT('toast.walletNotConnected') };
      setStatus('depositing');
      setError(null);
      try {
        // Excluir DEXes baseados em order book (Phoenix/OpenBook) que disparam
        // 'create_open_orders' e demoram demais para confirmar, e restringir
        // intermediários para evitar rotas longas que estouram 30s.
        const quote = await jupiterService.getQuote('USDC', 'SYRUPUSDC', amountUsdc, 150, {
          excludeDexes: 'Phoenix,Openbook,Openbook V2',
          restrictIntermediateTokens: true,
          maxAccounts: 32,
        });
        if (!quote?.rawQuote) throw new Error(uiT('rwa.err.quoteUsdcSyrup'));
        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!result.success) throw new Error(result.error || uiT('rwa.err.swapFailed'));

        console.log('[MapleSyrup] swap confirmado:', result.txSignature);
        // Comprovante do aporte: local primeiro, banco em seguida, fila de
        // reenvio se o banco falhar. Assim o custo nunca se perde.
        await persistRwaDeposit({
          wallet: address,
          asset: ASSET,
          amountUsdc,
          amountBrl: await usdToBrlNow(amountUsdc),
          tokenQty: quote.outputAmount,
          txHash: result.txSignature || null,
        });



        clearRwaRedeemGuard(address, ASSET);
        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'maple-syrup-deposit' },
        }));
        // Optimistic: emite mudança imediata para todas as instâncias.
        setBalance((prev) => {
          const next = prev + amountUsdc;
          setCachedRwaBalance(address, ASSET, next);
          emitRwaBalanceChanged(address, ASSET, next);
          return next;
        });
        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        // Fire-and-forget refresh — never block the caller (modal stays
        // "Processando" forever if an RPC hangs inside refresh()).
        void refresh();

        return { success: true, txSignature: result.txSignature };
      } catch (e: any) {
        const msg = e?.message || uiT('rwa.err.investFailed');
        setError(msg);
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
        return { success: false, error: msg };
      }
    },
    [address, signVersionedTx, refresh],
  );

  const withdraw = useCallback(async (onSignatureSent?: (sig: string) => void) => {
    if (!address) return { success: false, error: uiT('toast.walletNotConnected') };
    setStatus('withdrawing');
    setError(null);
    try {
      const onchainBal = await fetchSyrupBalance(address);
      if (onchainBal !== null && onchainBal <= 0) {
        // Nothing on-chain to swap, just clean DB rows.
        console.log('[MapleSyrup] nada on-chain, limpando rwa_investments...', { wallet: address });
        const { error: delErr, data: delData } = await supabase
          .from('rwa_investments' as any)
          .delete()
          .eq('wallet_address', address)
          .eq('asset', ASSET)
          .select();
        if (delErr) {
          console.error('[MapleSyrup] FALHA delete rwa_investments:', delErr);
        } else {
          console.log('[MapleSyrup] delete ok, rows removidas:', delData?.length ?? 0);
        }
        clearCachedRwaBalance(address, ASSET);
        clearLocalRwaDeposits(address, ASSET);
        invalidateTokenAccountCache(address, SYRUP_MINT);
        setStatus('success');
        setBalance(0);
        emitRwaBalanceChanged(address, ASSET, 0);
        setTimeout(() => setStatus('idle'), 3000);
        return { success: true };

      }
      if (onchainBal === null) throw new Error(uiT('rwa.err.onchainBalance'));

      const quote = await jupiterService.getQuote('SYRUPUSDC', 'USDC', onchainBal, 150, {
        excludeDexes: 'Phoenix,Openbook,Openbook V2',
        restrictIntermediateTokens: true,
        maxAccounts: 32,
      });
      if (!quote?.rawQuote) throw new Error(uiT('rwa.err.quoteSyrupUsdc'));
      const signFn = async (tx: any) => signVersionedTx(tx, address);
      const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
      if (!result.success) throw new Error(result.error || uiT('rwa.err.swapRedeemFailed'));

      console.log('[MapleSyrup] resgate confirmado:', result.txSignature);
      console.log('[MapleSyrup] deletando de rwa_investments...', { wallet: address });
      const { error: delErr, data: delData } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .eq('asset', ASSET)
        .select();
      if (delErr) {
        console.error('[MapleSyrup] FALHA delete rwa_investments:', delErr);
      } else {
        console.log('[MapleSyrup] delete ok, rows removidas:', delData?.length ?? 0);
      }


      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'maple-syrup-withdraw' },
      }));
      markRwaRedeemed(address, ASSET);
      clearCachedRwaBalance(address, ASSET);
      clearLocalRwaDeposits(address, ASSET);
      invalidateTokenAccountCache(address, SYRUP_MINT);
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      setBalance(0);
      emitRwaBalanceChanged(address, ASSET, 0);
      void refresh();

      return { success: true, txSignature: result.txSignature };
    } catch (e: any) {
      const msg = e?.message || uiT('toast.redeemError');
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);

  return { balance, investedBrl, earningsUsd, currentValueUsd: currentValueUsd > 0 ? currentValueUsd : balance, variationUsd, status, error, firstDepositAt, approximateDate: approximate, apy, deposit, withdraw, refresh, isReady: hasLoaded };
};

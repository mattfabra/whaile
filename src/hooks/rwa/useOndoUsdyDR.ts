/**
 * useOndoUsdyDR — "Dólar Rendendo" (Renda Real) via Ondo USDY.
 *
 * USDY é dólar tokenizado lastreado em Treasuries de curto prazo dos EUA.
 * O rendimento é acumulado por rebase (o preço do USDY sobe em relação ao
 * USD). Aqui expomos como produto "Dólar Rendendo" — separado da Renda
 * Fixa Americana (que usa Maple syrupUSDC) via asset key próprio.
 *
 * Fonte de saldo: token SPL USDY on-chain + linhas de rwa_investments
 * marcadas como ONDO-USDY-DR.
 *
 * Depósito: swap USDC USDY via Jupiter.
 * Resgate: swap USDY USDC (quantidade proporcional às linhas DR do usuário).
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
import { resolveRwaPosition, clearLocalRwaDeposits, getLocalRwaDeposits } from './rwaCostBasis';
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
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { uiT } from '@/lib/i18n/messages';


const USDY_MINT = 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6';
const ASSET = 'ONDO-USDY-DR';

async function fetchUsdyBalance(wallet: string): Promise<number | null> {
  try {
    const raw = await getTokenAccountsByOwnerCached(wallet, USDY_MINT);
    // Ignora saldo fantasma logo após um resgate (RPC ainda não indexou).
    return guardOnchainAfterRedeem(wallet, ASSET, raw);
  } catch (e) {
    console.warn('[useOndoUsdyDR] on-chain balance error:', e);
    return null;
  }
}

export const useOndoUsdyDR = (signOptions?: SolanaSignOptions): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign(signOptions);
  const APY = useLiveApyRates().rwa.ondoUsdy;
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
      fetchUsdyBalance(address),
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
      symbol: 'USDY',
      dbRows: rows,
      onchainQty: onchain,
    });

    const cached = getCachedRwaBalance(address, ASSET);
    const onchainErrored = onchain === null;
    let finalBal = resolved.principalUsd;
    if (finalBal <= 0) finalBal = onchainErrored ? cached : (resolved.marketUsd > 0 ? resolved.marketUsd : cached);

    console.log('[useOndoUsdyDR] refresh', {
      wallet: address, onchain, rows: rows.length, principal: resolved.principalUsd,
      market: resolved.marketUsd, variation: resolved.variationUsd, firstAt: resolved.firstAt,
    });

    if (isRwaRedeemGuardActive(address, ASSET)) finalBal = 0;

    // Verdade on-chain: se a leitura funcionou e o token não existe mais na
    // carteira, a posição foi resgatada (inclusive por WhatsApp/link). Zera
    // aqui para o Saldo Total não somar posição + tokens devolvidos.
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
  // Sincronização instantânea entre instâncias do mesmo hook.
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
        const quote = await jupiterService.getQuote('USDC', 'USDY', amountUsdc, 150, {
          excludeDexes: 'Phoenix,Openbook,Openbook V2',
          restrictIntermediateTokens: true,
          maxAccounts: 32,
        });
        if (!quote?.rawQuote) throw new Error(uiT('rwa.err.quoteUsdcUsdy'));
        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!result.success) throw new Error(result.error || uiT('rwa.err.swapFailed'));

        console.log('[OndoUsdyDR] swap confirmado:', result.txSignature);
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
          detail: { timestamp: Date.now(), source: 'ondo-usdy-dr-deposit' },
        }));
        setBalance((prev) => {
          const next = prev + amountUsdc;
          setCachedRwaBalance(address, ASSET, next);
          emitRwaBalanceChanged(address, ASSET, next);
          return next;
        });

        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        invalidateTokenAccountCache(address, USDY_MINT);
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
    setError(null);
    try {
      // Quanto USDY este produto (DR) representa? Soma amount_usdy das linhas DR
      // do usuário — não confundir com o saldo bruto de USDY na wallet, que
      // pode incluir outros produtos futuros baseados em USDY.
      const { data: drRows, error: drErr } = await supabase
        .from('rwa_investments' as any)
        .select('amount_usdy')
        .eq('wallet_address', address)
        .eq('asset', ASSET);
      if (drErr) throw drErr;
      const dbUsdy = Array.isArray(drRows)
        ? drRows.reduce((sum, r: any) => sum + Number(r?.amount_usdy || 0), 0)
        : 0;
      // Comprovante local cobre aportes cujo insert no banco falhou.
      const localUsdy = getLocalRwaDeposits(address, ASSET).reduce((s, e) => s + Number(e.qty || 0), 0);
      const targetUsdy = dbUsdy > 0 ? dbUsdy : localUsdy;

      invalidateTokenAccountCache(address, USDY_MINT);
      const onchainBal = await fetchUsdyBalance(address);
      if (onchainBal === null) throw new Error(uiT('rwa.err.onchainBalance'));

      // Fallback: se DB não tem amount_usdy registrado (linhas antigas), usa
      // tudo que está on-chain como base do resgate.
      const baseAmount = targetUsdy > 0 ? Math.min(targetUsdy, onchainBal) : onchainBal;
      const amountToSwap = baseAmount;

      console.log('[OndoUsdyDR][withdraw]', { targetUsdy, onchainBal, amountToSwap });

      if (amountToSwap <= 0) {
        // Nada on-chain para resgatar — apenas limpar rows órfãos.
        console.log('[OndoUsdyDR][withdraw] nada on-chain — limpando linhas órfãs');
        const { error: delErr } = await supabase
          .from('rwa_investments' as any)
          .delete()
          .eq('wallet_address', address)
          .eq('asset', ASSET);
        if (delErr) console.error('[OndoUsdyDR] FALHA delete órfão:', delErr);
        clearCachedRwaBalance(address, ASSET);
        clearLocalRwaDeposits(address, ASSET);
        setBalance(0);
        emitRwaBalanceChanged(address, ASSET, 0);

        return { success: true };
      }

      setStatus('withdrawing');

      // 1ª tentativa: rota otimizada (filtros restritivos)
      let quote = await jupiterService.getQuote('USDY', 'USDC', amountToSwap, 150, {
        excludeDexes: 'Phoenix,Openbook,Openbook V2',
        restrictIntermediateTokens: true,
        maxAccounts: 32,
      }).catch((e) => { console.warn('[OndoUsdyDR][withdraw] quote restrita falhou:', e?.message); return null; });

      // 2ª tentativa: rota aberta com slippage maior
      if (!quote?.rawQuote) {
        console.log('[OndoUsdyDR][withdraw] tentando rota aberta USDY→USDC…');
        quote = await jupiterService.getQuote('USDY', 'USDC', amountToSwap, 300).catch((e) => {
          console.warn('[OndoUsdyDR][withdraw] quote aberta falhou:', e?.message);
          return null;
        });
      }

      if (!quote?.rawQuote) {
        throw new Error(uiT('rwa.err.routeUsdyUsdc'));
      }

      console.log('[OndoUsdyDR][withdraw] quote OK, executando swap…', { outAmount: quote.outputAmount });
      const signFn = async (tx: any) => signVersionedTx(tx, address);
      const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
      if (!result.success) throw new Error(result.error || uiT('rwa.err.swapRedeemFailed'));

      const { error: delErr } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .eq('asset', ASSET);
      if (delErr) console.error('[OndoUsdyDR] FALHA delete:', delErr);

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'ondo-usdy-dr-withdraw' },
      }));
      markRwaRedeemed(address, ASSET);
      clearCachedRwaBalance(address, ASSET);
      clearLocalRwaDeposits(address, ASSET);
      invalidateTokenAccountCache(address, USDY_MINT);
      setBalance(0);
      emitRwaBalanceChanged(address, ASSET, 0);

      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      void refresh();
      return { success: true, txSignature: result.txSignature };
    } catch (e: any) {
      const msg = e?.message || uiT('toast.redeemError');
      console.error('[OndoUsdyDR][withdraw] erro:', msg);
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);


  return { balance, investedBrl, earningsUsd, currentValueUsd: currentValueUsd > 0 ? currentValueUsd : balance, variationUsd, status, error, firstDepositAt, approximateDate: approximate, apy: APY, deposit, withdraw, refresh, isReady: hasLoaded };
};

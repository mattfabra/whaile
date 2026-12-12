import { assessPriceImpact, formatImpactPct } from "@/lib/swap/priceImpactGuard";
/**
 * usePaxgGold — "Ouro Digital" (Renda Real) via PAXG (Paxos Gold, ponte para Solana).
 *
 * PAXG é um token lastreado 1:1 em ouro físico custodiado pela Paxos em cofres
 * em Londres (LBMA-approved). O "rendimento" NÃO vem de juros — vem da
 * valorização do ouro em dólar. Aqui expomos como produto "Ouro Digital"
 * dentro da seção de Renda Real, mesmo modelo dos outros produtos RWA.
 *
 * Fonte de saldo: token SPL PAXG on-chain + linhas de rwa_investments
 * marcadas como PAXOS-PAXG-GOLD (amount_usdc = principal em USDC,
 * amount_usdy = quantidade de PAXG comprada).
 *
 * Depósito: swap USDC PAXG via Jupiter.
 * Resgate: swap PAXG USDC (quantidade proporcional às linhas Gold do usuário).
 */
import { useCallback, useEffect, useState } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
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

const PAXG_MINT = '5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW';
const ASSET = 'PAXOS-PAXG-GOLD';
// Ouro não paga juros; o "rendimento" é a valorização do metal em dólar.
// Deixamos APY=0 para não sugerir yield fixo — o card mostra "variação do
// preço do ouro" e o earningsUsd é calculado por delta on-chain.
const APY = 0;

async function fetchPaxgBalance(wallet: string): Promise<number | null> {
  try {
    const raw = await getTokenAccountsByOwnerCached(wallet, PAXG_MINT);
    // Ignora saldo fantasma logo após um resgate (RPC ainda não indexou).
    return guardOnchainAfterRedeem(wallet, ASSET, raw);
  } catch (e) {
    console.warn('[usePaxgGold] on-chain balance error:', e);
    return null;
  }
}

export const usePaxgGold = (): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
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
      fetchPaxgBalance(address),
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
      symbol: 'PAXG',
      dbRows: rows,
      onchainQty: onchain,
    });

    const cached = getCachedRwaBalance(address, ASSET);
    const onchainErrored = onchain === null;
    let finalBal = resolved.principalUsd;
    if (finalBal <= 0) finalBal = onchainErrored ? cached : (resolved.marketUsd > 0 ? resolved.marketUsd : cached);

    console.log('[usePaxgGold] refresh', {
      wallet: address, onchain, rows: rows.length, principal: resolved.principalUsd,
      market: resolved.marketUsd, variation: resolved.variationUsd, firstAt: resolved.firstAt,
    });

    if (isRwaRedeemGuardActive(address, ASSET)) finalBal = 0;

    if (!onchainErrored && (onchain ?? 0) <= 1e-8 && finalBal > 0) {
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
      if (!address) return { success: false, error: 'Carteira não conectada' };
      setStatus('depositing');
      setError(null);
      try {
        // Ouro tem menos liquidez em Solana — usar slippage maior desde a 1ª tentativa.
        let quote = await jupiterService.getQuote('USDC', 'PAXG', amountUsdc, 300, {
          restrictIntermediateTokens: true,
          maxAccounts: 32,
        }).catch((e) => { console.warn('[PaxgGold] quote restrita falhou:', e?.message); return null; });

        if (!quote?.rawQuote) {
          quote = await jupiterService.getQuote('USDC', 'PAXG', amountUsdc, 500).catch(() => null);
        }
        if (!quote?.rawQuote) throw new Error('Não foi possível obter cotação USDC PAXG');
        assertPaxgImpact(quote.priceImpact);

        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!result.success) throw new Error(result.error || 'Falha no swap');

        console.log('[PaxgGold] swap confirmado:', result.txSignature);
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
          detail: { timestamp: Date.now(), source: 'paxg-gold-deposit' },
        }));
        setBalance((prev) => {
          const next = prev + amountUsdc;
          setCachedRwaBalance(address, ASSET, next);
          emitRwaBalanceChanged(address, ASSET, next);
          return next;
        });

        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        invalidateTokenAccountCache(address, PAXG_MINT);
        void refresh();
        return { success: true, txSignature: result.txSignature };
      } catch (e: any) {
        const msg = e?.message || 'Erro ao investir em Ouro Digital';
        setError(msg);
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
        return { success: false, error: msg };
      }
    },
    [address, signVersionedTx, refresh],
  );

  const withdraw = useCallback(async (onSignatureSent?: (sig: string) => void) => {
    if (!address) return { success: false, error: 'Carteira não conectada' };
    setError(null);
    try {
      const { data: rows, error: dbErr } = await supabase
        .from('rwa_investments' as any)
        .select('amount_usdy')
        .eq('wallet_address', address)
        .eq('asset', ASSET);
      if (dbErr) throw dbErr;
      const dbPaxg = Array.isArray(rows)
        ? rows.reduce((sum, r: any) => sum + Number(r?.amount_usdy || 0), 0)
        : 0;
      // Comprovante local cobre aportes cujo insert no banco falhou.
      const localPaxg = getLocalRwaDeposits(address, ASSET).reduce((s, e) => s + Number(e.qty || 0), 0);
      const targetPaxg = dbPaxg > 0 ? dbPaxg : localPaxg;

      invalidateTokenAccountCache(address, PAXG_MINT);
      const onchainBal = await fetchPaxgBalance(address);
      if (onchainBal === null) throw new Error('Não foi possível ler saldo on-chain. Tente novamente.');

      const amountToSwap = targetPaxg > 0 ? Math.min(targetPaxg, onchainBal) : onchainBal;
      console.log('[PaxgGold][withdraw]', { targetPaxg, onchainBal, amountToSwap });

      if (amountToSwap <= 0) {
        const { error: delErr } = await supabase
          .from('rwa_investments' as any)
          .delete()
          .eq('wallet_address', address)
          .eq('asset', ASSET);
        if (delErr) console.error('[PaxgGold] delete órfão:', delErr);
        clearCachedRwaBalance(address, ASSET);
        clearLocalRwaDeposits(address, ASSET);
        setBalance(0);
        emitRwaBalanceChanged(address, ASSET, 0);
        return { success: true };
      }

      setStatus('withdrawing');

      let quote = await jupiterService.getQuote('PAXG', 'USDC', amountToSwap, 300, {
        restrictIntermediateTokens: true,
        maxAccounts: 32,
      }).catch((e) => { console.warn('[PaxgGold][withdraw] quote restrita falhou:', e?.message); return null; });

      if (!quote?.rawQuote) {
        quote = await jupiterService.getQuote('PAXG', 'USDC', amountToSwap, 500).catch(() => null);
      }
      if (!quote?.rawQuote) {
        throw new Error('Não foi possível obter rota PAXG USDC no momento. Tente novamente em instantes.');
      }
      assertPaxgImpact(quote.priceImpact);

      const signFn = async (tx: any) => signVersionedTx(tx, address);
      const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
      if (!result.success) throw new Error(result.error || 'Falha no swap de resgate');

      const { error: delErr } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .eq('asset', ASSET);
      if (delErr) console.error('[PaxgGold] FALHA delete:', delErr);

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'paxg-gold-withdraw' },
      }));
      markRwaRedeemed(address, ASSET);
      clearCachedRwaBalance(address, ASSET);
      clearLocalRwaDeposits(address, ASSET);
      invalidateTokenAccountCache(address, PAXG_MINT);
      setBalance(0);
      emitRwaBalanceChanged(address, ASSET, 0);

      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      void refresh();
      return { success: true, txSignature: result.txSignature };
    } catch (e: any) {
      const msg = e?.message || 'Erro ao resgatar Ouro Digital';
      console.error('[PaxgGold][withdraw] erro:', msg);
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);

  return { balance, investedBrl, earningsUsd, currentValueUsd: currentValueUsd > 0 ? currentValueUsd : balance, variationUsd, status, error, firstDepositAt, approximateDate: approximate, apy: APY, deposit, withdraw, refresh, isReady: hasLoaded };
};

/** Blocks PAXG deposits/redeems when the Jupiter route impact is harmful (> 10%). */
function assertPaxgImpact(priceImpactFraction: number | null | undefined) {
  const impact = assessPriceImpact({
    priceImpactFraction,
    // Missing impact must not look safe for RWA gold swaps.
    requireAssessment: priceImpactFraction == null,
  });
  if (impact.level === 'blocked') {
    throw new Error(
      priceImpactFraction == null
        ? 'Operação bloqueada pela trava de segurança: impacto de preço indisponível para esta rota. Tente novamente em instantes.'
        : `Operação bloqueada pela trava de segurança: impacto de preço de ${formatImpactPct(impact.impactPct)}. O ouro está sem liquidez suficiente agora. Tente um valor menor ou mais tarde.`,
    );
  }
}

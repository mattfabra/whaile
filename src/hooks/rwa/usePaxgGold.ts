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
import { getRwaTokenUsdRate } from './rwaPriceCache';
import {
  getCachedRwaBalance,
  setCachedRwaBalance,
  clearCachedRwaBalance,
  emitRwaBalanceChanged,
  subscribeRwaBalanceChanged,
} from './rwaBalanceCache';

const PAXG_MINT = '5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW';
const ASSET = 'PAXOS-PAXG-GOLD';
// Ouro não paga juros; o "rendimento" é a valorização do metal em dólar.
// Deixamos APY=0 para não sugerir yield fixo — o card mostra "variação do
// preço do ouro" e o earningsUsd é calculado por delta on-chain.
const APY = 0;

async function fetchPaxgBalance(wallet: string): Promise<number | null> {
  try {
    return await getTokenAccountsByOwnerCached(wallet, PAXG_MINT);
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
    const [onchain, dbRows] = await Promise.all([
      fetchPaxgBalance(address),
      supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, amount_usdy, amount_brl, created_at')
        .eq('wallet_address', address)
        .eq('asset', ASSET)
        .order('created_at', { ascending: true }),
    ]);

    let dbBalance = 0;
    let earliest: string | null = null;
    const rows = !dbRows.error && Array.isArray(dbRows.data) ? dbRows.data : [];
    dbBalance = rows.reduce((sum, r: any) => sum + Number(r?.amount_usdc || 0), 0);
    const dbTokenQty = rows.reduce((sum, r: any) => sum + Number(r?.amount_usdy || 0), 0);
    // Soma dos valores em reais gravados no aporte. Só usamos se TODAS as
    // linhas tiverem o histórico; senão o card converte pelo câmbio de hoje.
    const brlRows = (rows as any[]) || [];
    const allHaveBrl = brlRows.length > 0 && brlRows.every((r: any) => r?.amount_brl !== null && r?.amount_brl !== undefined);
    const brlSum = brlRows.reduce((sum: number, r: any) => sum + Number(r?.amount_brl || 0), 0);
    setInvestedBrl(allHaveBrl && brlSum > 0 ? brlSum : null);
    if (dbBalance < 0) dbBalance = 0;
    earliest = (rows[0] as any)?.created_at || null;

    const onchainErrored = onchain === null;
    const onchainNum = onchain ?? 0;
    const cached = getCachedRwaBalance(address, ASSET);
    // DB é a fonte de verdade do PRINCIPAL (valor em USDC investido).
    // Sem linhas no DB = sem posição Whaile: eventual PAXG on-chain é do
    // usuário (fora do produto) e não deve reaparecer como posição ativa.
    let finalBal: number;
    if (onchainErrored) {
      // Falha de RPC: preserva cache para evitar flicker do card.
      finalBal = Math.max(cached, dbBalance);
    } else if (rows.length === 0) {
      finalBal = 0;
    } else if (dbBalance > 0) {
      finalBal = dbBalance;
    } else if (onchainNum > 0) {
      finalBal = onchainNum; // sem principal registrado, mostra qty PAXG (~USD approx)
    } else {
      finalBal = 0;
    }

    // Sem posição registrada: garante que outras instâncias do hook
    // (Posicoes, RwaSection, snapshot) sincronizem o zero imediatamente.
    if (!onchainErrored && rows.length === 0) {
      earliest = null;
      clearCachedRwaBalance(address, ASSET);
      emitRwaBalanceChanged(address, ASSET, 0);
    }

    console.log('[usePaxgGold] refresh', { wallet: address, onchain, dbBalance, cached, finalBal, rows: rows.length });
    setBalance(finalBal);
    if (finalBal > 0) setCachedRwaBalance(address, ASSET, finalBal);
    setFirstDepositAt(earliest);

    // Rendimento real: (PAXG on-chain * preço PAXG em USD) - principal DB.
    if (dbTokenQty > 0 && dbBalance > 0) {
      try {
        const rate = await getRwaTokenUsdRate('PAXG' as any);
        const pricedQty = !onchainErrored && onchainNum > 0
          ? Math.min(dbTokenQty, onchainNum)
          : dbTokenQty;
        const marketUsd = pricedQty * rate;
        setCurrentValueUsd(marketUsd);
        setVariationUsd(marketUsd - dbBalance);
        setEarningsUsd(Math.max(0, marketUsd - dbBalance));
      } catch {
        // Preserva último preço válido.
      }
    } else if (rows.length === 0) {
      setCurrentValueUsd(finalBal);
      setVariationUsd(0);
      setEarningsUsd(0);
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

        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!result.success) throw new Error(result.error || 'Falha no swap');

        console.log('[PaxgGold] swap confirmado:', result.txSignature);
        const { error: insertError } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: ASSET,
            amount_usdc: amountUsdc,
            // Congela o valor em reais do aporte (evita o "Investido" oscilar com o dólar)
            amount_brl: await usdToBrlNow(amountUsdc),
            amount_usdy: quote.outputAmount, // quantidade de PAXG comprada
            tx_hash: result.txSignature || null,
          });
        if (insertError) console.error('[PaxgGold] FALHA insert:', insertError);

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

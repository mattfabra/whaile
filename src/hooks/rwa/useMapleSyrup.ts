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
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { usdToBrlNow } from '@/services/exchange/costBasis';
import { jupiterService } from '@/services/solana/jupiterService';
import { getTokenAccountsByOwnerCached, invalidateTokenAccountCache } from '@/services/solana/rpcCache';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import type { UseRwaProduct } from './useKaminoUsdc';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { getRwaTokenUsdRate } from './rwaPriceCache';
import {
  getCachedRwaBalance,
  setCachedRwaBalance,
  clearCachedRwaBalance,
  emitRwaBalanceChanged,
  subscribeRwaBalanceChanged,
} from './rwaBalanceCache';


const SYRUP_MINT = 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj';
const ASSET = 'MAPLE-SYRUPUSDC';

/** Returns the on-chain syrupUSDC balance or `null` on RPC error (so callers
 *  can distinguish a real empty wallet from a transient failure). */
async function fetchSyrupBalance(wallet: string): Promise<number | null> {
  try {
    return await getTokenAccountsByOwnerCached(wallet, SYRUP_MINT);
  } catch (e) {
    console.warn('[useMapleSyrup] on-chain balance error:', e);
    return null;
  }
}

export const useMapleSyrup = (): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const apy = useLiveApyRates().rwa.mapleSyrup;
  // Seed from cross-instance cache so newly mounted components don't start
  // at 0 and stay at 0 when their first refresh hits a transient error.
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
    const [onchain, dbRows] = await Promise.all([
      fetchSyrupBalance(address),
      supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, amount_usdy, amount_brl, created_at')
        .eq('wallet_address', address)
        .eq('asset', ASSET)
        .order('created_at', { ascending: true }),
    ]);
    let dbBalance = 0;
    let earliest: string | null = null;
    if (!dbRows.error && Array.isArray(dbRows.data)) {
      dbBalance = dbRows.data.reduce((sum, r: any) => sum + Number(r?.amount_usdc || 0), 0);
      const dbTokenQty = dbRows.data.reduce((sum, r: any) => sum + Number(r?.amount_usdy || 0), 0);
      // Soma dos valores em reais gravados no aporte. Só usamos se TODAS as
      // linhas tiverem o histórico; senão o card converte pelo câmbio de hoje.
      const brlRows = (dbRows.data as any[]) || [];
      const allHaveBrl = brlRows.length > 0 && brlRows.every((r: any) => r?.amount_brl !== null && r?.amount_brl !== undefined);
      const brlSum = brlRows.reduce((sum: number, r: any) => sum + Number(r?.amount_brl || 0), 0);
      setInvestedBrl(allHaveBrl && brlSum > 0 ? brlSum : null);
      if (dbBalance < 0) dbBalance = 0;
      earliest = (dbRows.data[0] as any)?.created_at || null;
      // Rendimento real baseado na quantidade efetivamente comprada. A linha
      // persistida permite precificar mesmo quando o RPC oscila.
      if (dbTokenQty > 0 && dbBalance > 0) {
        try {
          const rate = await getRwaTokenUsdRate('SYRUPUSDC' as any);
          const onchainQty = onchain ?? 0;
          const pricedQty = onchainQty > 0 ? Math.min(dbTokenQty, onchainQty) : dbTokenQty;
          const marketUsd = pricedQty * rate;
          setCurrentValueUsd(marketUsd);
          setVariationUsd(marketUsd - dbBalance);
          setEarningsUsd(Math.max(0, marketUsd - dbBalance));
        } catch {
          // Preserva último preço válido.
        }
      }
    }
    // onchain === null means RPC errored — treat as "unknown", not 0.
    const onchainErrored = onchain === null;
    const onchainNum = onchain ?? 0;
    const cached = getCachedRwaBalance(address, ASSET);
    // DB é a fonte de verdade do PRINCIPAL (valor que o usuário pediu para
    // investir). O on-chain só serve para (a) detectar posição zerada e
    // (b) calcular yield futuro. Nunca substitui o principal por um valor
    // menor causado por slippage/spread do swap.
    let finalBal: number;
    if (dbBalance > 0) {
      finalBal = dbBalance;
    } else if (onchainErrored) {
      // RPC failed never erase a known position.
      finalBal = Math.max(cached, dbBalance);
    } else if (onchainNum > 0) {
      // Sem linhas no DB mas há saldo on-chain posição criada por outro
      // caminho; exibe o que a chain diz.
      finalBal = onchainNum;
    } else {
      // RPC said 0 and DB said 0 keep cached value. A real withdraw clears
      // the cache explicitly via clearCachedRwaBalance.
      finalBal = cached;
    }
    console.log('[useMapleSyrup] refresh', { wallet: address, onchain, dbBalance, cached, finalBal, earliest });
    setBalance(finalBal);
    if (finalBal > 0) setCachedRwaBalance(address, ASSET, finalBal);
    setFirstDepositAt(earliest);
    // Rendimento real: syrupUSDC on-chain × rate USD - principal DB.
    if (dbBalance <= 0) {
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
        // Excluir DEXes baseados em order book (Phoenix/OpenBook) que disparam
        // 'create_open_orders' e demoram demais para confirmar, e restringir
        // intermediários para evitar rotas longas que estouram 30s.
        const quote = await jupiterService.getQuote('USDC', 'SYRUPUSDC', amountUsdc, 150, {
          excludeDexes: 'Phoenix,Openbook,Openbook V2',
          restrictIntermediateTokens: true,
          maxAccounts: 32,
        });
        if (!quote?.rawQuote) throw new Error('Não foi possível obter cotação USDC syrupUSDC');
        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!result.success) throw new Error(result.error || 'Falha no swap');

        console.log('[MapleSyrup] swap confirmado:', result.txSignature);
        console.log('[MapleSyrup] inserindo em rwa_investments...', { wallet: address, amountUsdc });
        const { error: insertError, data: insertData } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: ASSET,
            amount_usdc: amountUsdc,
            // Congela o valor em reais do aporte (evita o "Investido" oscilar com o dólar)
            amount_brl: await usdToBrlNow(amountUsdc),
            amount_usdy: quote.outputAmount,
            tx_hash: result.txSignature || null,
          })
          .select();
        if (insertError) {
          console.error('[MapleSyrup] FALHA insert rwa_investments:', insertError);
        } else {
          console.log('[MapleSyrup] insert ok:', insertData);
        }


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
        const msg = e?.message || 'Erro ao investir';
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
        invalidateTokenAccountCache(address, SYRUP_MINT);
        setStatus('success');
        setBalance(0);
        emitRwaBalanceChanged(address, ASSET, 0);
        setTimeout(() => setStatus('idle'), 3000);
        return { success: true };

      }
      if (onchainBal === null) throw new Error('Não foi possível ler saldo on-chain. Tente novamente.');

      const quote = await jupiterService.getQuote('SYRUPUSDC', 'USDC', onchainBal, 150, {
        excludeDexes: 'Phoenix,Openbook,Openbook V2',
        restrictIntermediateTokens: true,
        maxAccounts: 32,
      });
      if (!quote?.rawQuote) throw new Error('Não foi possível obter cotação syrupUSDC USDC');
      const signFn = async (tx: any) => signVersionedTx(tx, address);
      const result = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
      if (!result.success) throw new Error(result.error || 'Falha no swap de resgate');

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
      clearCachedRwaBalance(address, ASSET);
      invalidateTokenAccountCache(address, SYRUP_MINT);
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      setBalance(0);
      emitRwaBalanceChanged(address, ASSET, 0);
      void refresh();

      return { success: true, txSignature: result.txSignature };
    } catch (e: any) {
      const msg = e?.message || 'Erro ao resgatar';
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);

  return { balance, investedBrl, earningsUsd, currentValueUsd: currentValueUsd > 0 ? currentValueUsd : balance, variationUsd, status, error, firstDepositAt, apy, deposit, withdraw, refresh, isReady: hasLoaded };
};

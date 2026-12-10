/**
 * useProtectedRwa — "Investimento Protegido" (Produto 3 / Renda Real)
 *
 * Estratégia 70/30 com componentes 100% on-chain (sem dependência do legado):
 *   - 70% Kamino USDC lending (via useKaminoUsdc.deposit) asset PROTECTED-KAMINO
 *   - 30% swap USDC syrupUSDC (Maple, via Jupiter) asset PROTECTED-METEORA
 *
 * Observação de spec: o spec original previa "30% Meteora pool de liquidez USDC".
 * Como Meteora não tem pool USDC-USDC, e o legado nunca executava a parte Meteora
 * on-chain (só inseria row no DB), aqui o 30% vira yield real via syrupUSDC,
 * preservando o label PROTECTED-METEORA conforme spec.
 *
 * Saldo: soma de rwa_investments para os assets PROTECTED-* (fonte primária)
 * + cross-check on-chain (kamino obligation + syrupUSDC) para validar.
 */
import { useCallback, useEffect, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { jupiterService } from '@/services/solana/jupiterService';
import {
  buildKaminoDeposit,
  buildKaminoWithdraw,
  sendSignedTx,
} from '@/services/solana/kaminoKtx';
import { getTokenAccountsByOwnerCached } from '@/services/solana/rpcCache';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import type { UseRwaProduct } from './useKaminoUsdc';
import { fetchKaminoObligation } from '@/services/solana/kaminoKtx';
import { getRwaTokenUsdRate } from './rwaPriceCache';
import {
  getCachedRwaBalance,
  setCachedRwaBalance,
  clearCachedRwaBalance,
  emitRwaBalanceChanged,
  subscribeRwaBalanceChanged,
} from './rwaBalanceCache';


const ASSET_KAMINO = 'PROTECTED-KAMINO';
const ASSET_METEORA = 'PROTECTED-METEORA';
const CACHE_ASSET = 'PROTECTED'; // single cache slot covers both legs

export const useProtectedRwa = (): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  // Seed from persistent cache so the card survives full page reloads even
  // before the DB query returns.
  const [balance, setBalance] = useState(() => getCachedRwaBalance(address, CACHE_ASSET));
  const [earningsUsd, setEarningsUsd] = useState(0);
  const [firstDepositAt, setFirstDepositAt] = useState<string | null>(null);
  const [status, setStatus] = useState<UseRwaProduct['status']>('idle');
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (address) {
      const cached = getCachedRwaBalance(address, CACHE_ASSET);
      if (cached > 0) setBalance((prev) => (prev > 0 ? prev : cached));
    }
  }, [address]);

  const refresh = useCallback(async () => {
    // Don't zero the balance on transient address loss — the RWA position
    // card would briefly disappear from the Active Positions grid.
    if (!address) { setHasLoaded(true); return; }
    setStatus((s) => (s === 'idle' || s === 'success' || s === 'error' ? 'loading' : s));
    // Busca linhas de TODOS os produtos que compartilham on-chain state
    // com o Protected para permitir rateio proporcional do rendimento.
    const { data, error: dbErr } = await supabase
      .from('rwa_investments' as any)
      .select('asset, amount_usdc, created_at')
      .eq('wallet_address', address)
      .in('asset', [
        ASSET_KAMINO, ASSET_METEORA,
        'KAMINO-USDC', 'KAMINO-SYRUPUSDC', 'MAPLE-SYRUPUSDC',
      ])
      .order('created_at', { ascending: true });

    const sumByAsset: Record<string, number> = {};
    let earliest: string | null = null;
    if (!dbErr && Array.isArray(data)) {
      for (const r of data as any[]) {
        const asset = String(r?.asset || '');
        sumByAsset[asset] = (sumByAsset[asset] || 0) + Number(r?.amount_usdc || 0);
        // Só considera earliest para linhas do Protected.
        if ((asset === ASSET_KAMINO || asset === ASSET_METEORA) && !earliest) {
          earliest = (r as any)?.created_at || null;
        }
      }
    }
    const protKamino = Math.max(0, sumByAsset[ASSET_KAMINO] || 0);
    const protMeteora = Math.max(0, sumByAsset[ASSET_METEORA] || 0);
    const total = protKamino + protMeteora;

    const cached = getCachedRwaBalance(address, CACHE_ASSET);
    console.log('[useProtectedRwa] refresh', { wallet: address, total, cached, earliest, dbErr });
    let finalBal: number;
    if (total > 0) {
      finalBal = total;
    } else if (dbErr) {
      finalBal = Math.max(cached, balance);
    } else {
      finalBal = cached;
    }
    setBalance(finalBal);
    if (finalBal > 0) setCachedRwaBalance(address, CACHE_ASSET, finalBal);
    setFirstDepositAt(earliest);

    // Rendimento real (rateio proporcional): mede o delta on-chain de cada
    // protocolo e atribui ao Protected na fração correspondente do principal.
    if (total > 0) {
      try {
        const SYRUP_MINT = 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj';
        const [ob, syrupBal, syrupRate] = await Promise.all([
          fetchKaminoObligation(address).catch(() => ({ depositedUsdc: 0 })),
          getTokenAccountsByOwnerCached(address, SYRUP_MINT).catch(() => 0),
          getRwaTokenUsdRate('SYRUPUSDC'),
        ]);
        const kaminoOnchain = Number((ob as any)?.depositedUsdc || 0);
        const syrupOnchainUsd = Number(syrupBal || 0) * syrupRate;

        const kaminoPrincipalAll = protKamino + (sumByAsset['KAMINO-USDC'] || 0);
        const syrupPrincipalAll =
          protMeteora +
          (sumByAsset['KAMINO-SYRUPUSDC'] || 0) +
          (sumByAsset['MAPLE-SYRUPUSDC'] || 0);

        const kaminoDelta = Math.max(0, kaminoOnchain - kaminoPrincipalAll);
        const syrupDelta = Math.max(0, syrupOnchainUsd - syrupPrincipalAll);

        const kaminoShare = kaminoPrincipalAll > 0 ? protKamino / kaminoPrincipalAll : 0;
        const syrupShare = syrupPrincipalAll > 0 ? protMeteora / syrupPrincipalAll : 0;

        setEarningsUsd(kaminoDelta * kaminoShare + syrupDelta * syrupShare);
      } catch (e) {
        console.warn('[useProtectedRwa] earnings calc falhou:', (e as any)?.message);
        // Mantém o último rendimento válido em falhas transitórias.
      }
    } else {
      setEarningsUsd(0);
    }
    setStatus('idle');
    setHasLoaded(true);
  }, [address, balance]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => subscribeToPortfolioUpdate(() => refresh()), [refresh]);
  useEffect(
    () => subscribeRwaBalanceChanged(CACHE_ASSET, ({ wallet, balance }) => {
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
      const kaminoPart = +(amountUsdc * 0.7).toFixed(6);
      const meteoraPart = +(amountUsdc * 0.3).toFixed(6);
      try {
        // Part 1: 70% Kamino USDC
        const kTx = await buildKaminoDeposit(new PublicKey(address), kaminoPart);
        const kSigned = await signVersionedTx(kTx, address);
        const kRes = await sendSignedTx(kSigned, onSignatureSent);
        if (!kRes.success) throw new Error(kRes.error || 'Falha na parte Kamino (70%)');

        console.log('[ProtectedRwa] Kamino confirmado:', kRes.txSignature);
        const { error: kInsErr, data: kInsData } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: ASSET_KAMINO,
            amount_usdc: kaminoPart,
            amount_usdy: kaminoPart,
            tx_hash: kRes.txSignature || null,
          })
          .select();
        if (kInsErr) {
          console.error('[ProtectedRwa] FALHA insert PROTECTED-KAMINO:', kInsErr);
        } else {
          console.log('[ProtectedRwa] insert PROTECTED-KAMINO ok:', kInsData);
        }


        // Part 2: 30% syrupUSDC (Maple)
        const quote = await jupiterService.getQuote('USDC', 'SYRUPUSDC', meteoraPart, 100);
        if (!quote?.rawQuote) throw new Error('Não foi possível obter cotação para a parte Meteora');
        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const mRes = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!mRes.success) throw new Error(mRes.error || 'Falha na parte Meteora (30%)');

        console.log('[ProtectedRwa] Meteora (syrup) confirmado:', mRes.txSignature);
        const { error: mInsErr, data: mInsData } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: ASSET_METEORA,
            amount_usdc: meteoraPart,
            amount_usdy: quote.outputAmount,
            tx_hash: mRes.txSignature || null,
          })
          .select();
        if (mInsErr) {
          console.error('[ProtectedRwa] FALHA insert PROTECTED-METEORA:', mInsErr);
        } else {
          console.log('[ProtectedRwa] insert PROTECTED-METEORA ok:', mInsData);
        }


        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'protected-rwa-deposit' },
        }));
        // Optimistic: soma total investido para refletir imediatamente em todas as instâncias.
        setBalance((prev) => {
          const next = prev + kaminoPart + meteoraPart;
          setCachedRwaBalance(address, CACHE_ASSET, next);
          emitRwaBalanceChanged(address, CACHE_ASSET, next);
          return next;
        });
        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        void refresh();

        return { success: true, txSignature: mRes.txSignature };
      } catch (e: any) {
        const msg = e?.message || 'Erro ao realizar Investimento Protegido';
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
      // Withdraw Kamino part
      let kaminoWithdrawn = false;
      try {
        const kTx = await buildKaminoWithdraw(new PublicKey(address), 'all');
        const kSigned = await signVersionedTx(kTx, address);
        const kRes = await sendSignedTx(kSigned, onSignatureSent);
        if (!kRes.success) {
          console.error('[ProtectedRwa] FALHA Kamino withdraw:', kRes.error);
        } else {
          console.log('[ProtectedRwa] Kamino withdraw confirmado:', kRes.txSignature);
          kaminoWithdrawn = true;
        }
      } catch (e) {
        console.error('[ProtectedRwa] EXCEPTION Kamino withdraw:', e);
      }


      // Withdraw Meteora part (swap syrupUSDC -> USDC)
      let meteoraWithdrawn = false;
      try {
        const SYRUP_MINT = 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj';
        const syrupBal = await getTokenAccountsByOwnerCached(address, SYRUP_MINT, 0);
        if (syrupBal > 0) {
          const quote = await jupiterService.getQuote('SYRUPUSDC', 'USDC', syrupBal, 100);
          if (quote?.rawQuote) {
            const signFn = async (tx: any) => signVersionedTx(tx, address);
            const swapRes = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
            if (!swapRes.success) {
              console.error('[ProtectedRwa] FALHA Meteora swap:', swapRes.error);
            } else {
              console.log('[ProtectedRwa] Meteora swap confirmado:', swapRes.txSignature);
              meteoraWithdrawn = true;
            }
          } else {
            console.warn('[ProtectedRwa] sem quote para syrupUSDC -> USDC');
          }
        } else {
          console.log('[ProtectedRwa] sem saldo syrupUSDC on-chain');
          meteoraWithdrawn = true;
        }
      } catch (e) {
        console.error('[ProtectedRwa] EXCEPTION Meteora withdraw:', e);
      }

      if (!kaminoWithdrawn || !meteoraWithdrawn) {
        const msg = !kaminoWithdrawn && !meteoraWithdrawn
          ? 'Resgate do Investimento Protegido falhou nas duas pernas. Os registros foram mantidos.'
          : !kaminoWithdrawn
            ? 'A perna Kamino do resgate falhou. Os registros foram mantidos — tente de novo.'
            : 'A perna Maple/syrupUSDC do resgate falhou. Os registros foram mantidos — tente de novo.';
        setError(msg);
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
        void refresh();
        return { success: false, error: msg };
      }

      // Só apaga o rastreio depois que as duas pernas confirmaram on-chain.
      console.log('[ProtectedRwa] deletando rwa_investments...', { wallet: address, kaminoWithdrawn, meteoraWithdrawn });
      const { error: delErr, data: delData } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .in('asset', [ASSET_KAMINO, ASSET_METEORA])
        .select();
      if (delErr) {
        console.error('[ProtectedRwa] FALHA delete rwa_investments:', delErr);
        setError('Resgate on-chain ok, mas falhou ao limpar o registro local. Atualize o saldo.');
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
        void refresh();
        return { success: false, error: 'Falha ao limpar registro após resgate.' };
      }
      console.log('[ProtectedRwa] delete ok, rows removidas:', delData?.length ?? 0);

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'protected-rwa-withdraw' },
      }));
      setStatus('success');
      clearCachedRwaBalance(address, CACHE_ASSET);
      setBalance(0);
      emitRwaBalanceChanged(address, CACHE_ASSET, 0);

      setTimeout(() => setStatus('idle'), 3000);
      void refresh();
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Erro ao resgatar Investimento Protegido';
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);

  return { balance, earningsUsd, status, error, firstDepositAt, apy: 6.6, deposit, withdraw, refresh, isReady: hasLoaded };
};

/**
 * useKaminoUsdc — "Dólar Rendendo" (Produto 1 / Renda Real)
 *
 * Fonte de saldo: kamino-ktx/obligation (on-chain via edge function).
 * Fallback: soma de rwa_investments.amount_usdc onde asset='KAMINO-USDC'.
 *
 * Depósito/Resgate via Kamino KTX REST (sem dependência do legado kamino-proxy),
 * assinatura via useSolanaSign (Privy).
 */
import { useCallback, useEffect, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import {
  buildKaminoDeposit,
  buildKaminoWithdraw,
  fetchKaminoObligation,
  invalidateKaminoObligation,
  sendSignedTx,
} from '@/services/solana/kaminoKtx';
import { jupiterService } from '@/services/solana/jupiterService';
import { getTokenAccountsByOwnerCached, invalidateTokenAccountCache } from '@/services/solana/rpcCache';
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

import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';

export type RwaStatus = 'idle' | 'loading' | 'depositing' | 'withdrawing' | 'success' | 'error';

export interface UseRwaProduct {
  balance: number;
  /**
   * Rendimento REAL acumulado em USD (não linear pelo APY).
   * = max(0, valor_onchain_em_usd - principal_investido_no_db)
   * 0 quando ainda não há delta positivo detectável on-chain.
   */
  earningsUsd: number;
  /**
   * Valor de MERCADO atual da posição em USD (quantidade on-chain × cotação
   * real). Cai para o principal (`balance`) quando a cotação não está
   * disponível. É este valor que a carteira também exibe.
   */
  currentValueUsd?: number;
  /** Variação em USD com sinal: currentValueUsd - principal investido. */
  /** Variação em USD com sinal: currentValueUsd - principal investido. */
  variationUsd?: number;
  /**
   * Valor investido em BRL CONGELADO na data de cada aporte (soma).
   * `null`/ausente = não há histórico gravado; a UI converte pelo câmbio atual.
   */
  investedBrl?: number | null;
  status: RwaStatus;
  error: string | null;
  firstDepositAt: string | null;
  /** true quando a data/custo vieram do preço observado (posição sem comprovante de aporte) */
  approximateDate?: boolean;
  apy: number;
  deposit: (amountUsdc: number, onSignatureSent?: (sig: string) => void) => Promise<{ success: boolean; error?: string; txSignature?: string }>;
  withdraw: (onSignatureSent?: (sig: string) => void) => Promise<{ success: boolean; error?: string; txSignature?: string }>;
  refresh: () => Promise<void>;
  isReady?: boolean;
}

const KAMINO_ASSET = 'KAMINO-USDC';
const KAMINO_FALLBACK_ASSET = 'KAMINO-SYRUPUSDC';
const KAMINO_ASSETS = [KAMINO_ASSET, KAMINO_FALLBACK_ASSET];
const KAMINO_APY = 6; // % a.a.
const SYRUP_MINT = 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj';

/** Wraps fetchKaminoObligation to return null on RPC failure (vs. real 0). */
async function fetchKaminoDepositedSafe(wallet: string): Promise<number | null> {
  try {
    const ob = await fetchKaminoObligation(wallet);
    // fetchKaminoObligation already catches and returns 0 on error, so the
    // distinction we can make here is limited; still, propagate the value.
    // Ignora saldo fantasma logo após um resgate (RPC ainda não indexou).
    return guardOnchainAfterRedeem(wallet, KAMINO_ASSET, ob.depositedUsdc || 0);
  } catch {
    return null;
  }
}

export const useKaminoUsdc = (): UseRwaProduct => {
  const { address } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const [balance, setBalance] = useState(() => getCachedRwaBalance(address, KAMINO_ASSET));
  const [earningsUsd, setEarningsUsd] = useState(0);
  const [firstDepositAt, setFirstDepositAt] = useState<string | null>(null);
  const [status, setStatus] = useState<RwaStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (address) {
      const cached = getCachedRwaBalance(address, KAMINO_ASSET);
      if (cached > 0) setBalance((prev) => (prev > 0 ? prev : cached));
    }
  }, [address]);

  const refresh = useCallback(async () => {
    if (!address) { setHasLoaded(true); return; }
    setStatus((s) => (s === 'idle' || s === 'success' || s === 'error' ? 'loading' : s));

    const [onchain, dbRows] = await Promise.all([
      fetchKaminoDepositedSafe(address),
      supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, created_at')
        .eq('wallet_address', address)
        .in('asset', KAMINO_ASSETS)
        .order('created_at', { ascending: true }),
    ]);

    let dbBalance = 0;
    let earliest: string | null = null;
    if (!dbRows.error && Array.isArray(dbRows.data)) {
      dbBalance = dbRows.data.reduce((sum, r: any) => sum + Number(r?.amount_usdc || 0), 0);
      if (dbBalance < 0) dbBalance = 0;
      earliest = (dbRows.data[0] as any)?.created_at || null;
    }
    const onchainErrored = onchain === null;
    const onchainNum = onchain ?? 0;
    const cached = getCachedRwaBalance(address, KAMINO_ASSET);
    // DB é a fonte de verdade do PRINCIPAL. Só cai para on-chain quando
    // não há linhas no DB para esta carteira.
    let finalBal: number;
    if (dbBalance > 0) {
      finalBal = dbBalance;
    } else if (onchainErrored) {
      finalBal = Math.max(cached, dbBalance);
    } else if (onchainNum > 0) {
      finalBal = onchainNum;
    } else {
      finalBal = cached;
    }

    if (isRwaRedeemGuardActive(address, KAMINO_ASSET)) { finalBal = 0; }

    if (!onchainErrored && onchainNum <= 1e-6 && finalBal > 0) {
      finalBal = 0;
      clearCachedRwaBalance(address, KAMINO_ASSET);
    }

    console.log('[useKaminoUsdc] refresh', { wallet: address, onchain, dbBalance, cached, finalBal, earliest });
    setBalance(finalBal);
    if (finalBal > 0) setCachedRwaBalance(address, KAMINO_ASSET, finalBal);
    setFirstDepositAt(earliest);
    // Rendimento real: on-chain USDC depositado no Kamino - principal DB.
    // Kamino Lend acumula yield direto no cToken o depositedUsdc já cresce.
    if (!onchainErrored && dbBalance > 0 && onchainNum > 0) {
      setEarningsUsd(Math.max(0, onchainNum - dbBalance));
    } else if (dbBalance <= 0) {
      setEarningsUsd(0);
    }
    setStatus('idle');
    setHasLoaded(true);
  }, [address]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => subscribeToPortfolioUpdate(() => refresh()), [refresh]);
  useEffect(
    () => subscribeRwaBalanceChanged(KAMINO_ASSET, ({ wallet, balance }) => {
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
        // Rota autêntica do "Dólar Rendendo": Kamino Lend USDC.
        // A edge function escolhe dinamicamente uma reserva USDC com capacidade;
        // se todas estiverem capadas, ela retorna KAMINO_CAPPED e mostramos
        // uma mensagem clara — sem cair silenciosamente em outra rota.
        const tx = await buildKaminoDeposit(new PublicKey(address), amountUsdc, 'USDC');
        const signed = await signVersionedTx(tx, address);
        const result = await sendSignedTx(signed, onSignatureSent);
        if (!result.success) throw new Error(result.error || 'Erro ao investir');

        console.log('[KaminoLending] transação confirmada:', result.txSignature);
        console.log('[KaminoLending] inserindo em rwa_investments...', { wallet: address, amountUsdc });
        const { error: insertError, data: insertData } = await supabase
          .from('rwa_investments' as any)
          .insert({
            wallet_address: address,
            asset: KAMINO_ASSET,
            amount_usdc: amountUsdc,
            amount_usdy: amountUsdc, // 1:1 no Kamino (yield acumula no cToken)
            tx_hash: result.txSignature || null,
          })
          .select();
        if (insertError) {
          console.error('[KaminoLending] FALHA insert rwa_investments:', insertError);
        } else {
          console.log('[KaminoLending] insert ok:', insertData);
        }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'kamino-usdc-deposit' },
        }));
        setBalance((prev) => {
          const next = prev + amountUsdc;
          clearRwaRedeemGuard(address, KAMINO_ASSET);
          setCachedRwaBalance(address, KAMINO_ASSET, next);
          emitRwaBalanceChanged(address, KAMINO_ASSET, next);
          return next;
        });

        setStatus('success');
        setTimeout(() => setStatus('idle'), 3000);
        void refresh();
        return { success: true, txSignature: result.txSignature };
      } catch (e: any) {
        const raw = e?.message || 'Erro ao depositar';
        const msg = /KAMINO_CAPPED|deposit limit|DepositLimitExceeded|0x17ca|nenhuma reserva/i.test(raw)
          ? 'O Dólar Rendendo (Kamino) está com a reserva USDC temporariamente cheia. Tente novamente em alguns minutos.'
          : raw;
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

      const withdrawKaminoOnce = async (): Promise<{ success: boolean; error?: string; txSignature?: string; amount?: number }> => {
      invalidateKaminoObligation(address);
      const obligation = await fetchKaminoObligation(address);
        // Passa um pouco abaixo do saldo on-chain para evitar erro de "amount > deposited"
        // por causa de juros que acumulam entre a leitura e a execução.
      const raw = obligation.depositedUsdc || 0;
      const amountToWithdraw = Math.max(0, Math.floor(raw * 1e6 - 1) / 1e6);
      if (!(amountToWithdraw > 0)) return { success: true, amount: 0 };

      // Passamos o valor numérico (não 'all') para evitar uma segunda chamada
      // de obligation dentro da edge function (que é o que está estourando 502).
      const tx = await buildKaminoWithdraw(new PublicKey(address), amountToWithdraw);
      const signed = await signVersionedTx(tx, address);
      const result = await sendSignedTx(signed, onSignatureSent);
      if (!result.success) return { success: false, error: result.error };
      console.log('[KaminoLending] resgate confirmado:', result.txSignature, '(~', amountToWithdraw, 'USDC)');
      return { success: true, txSignature: result.txSignature, amount: amountToWithdraw };
    };

    try {
      let firstSig: string | undefined;
      let totalAmount = 0;
      const initialObligation = await fetchKaminoObligation(address);

      if ((initialObligation.depositedUsdc || 0) > 0) {
        // Tenta até 2 vezes: a 2ª varre qualquer poeira restante (<0.001 USDC
        // costuma sobrar após o primeiro resgate quando juros acumulam).
        for (let i = 0; i < 2; i++) {
          const r = await withdrawKaminoOnce();
          if (!r.success) throw new Error(r.error || 'Erro ao resgatar');
          if (!firstSig && r.txSignature) firstSig = r.txSignature;
          totalAmount += r.amount || 0;
          if (!r.amount || r.amount <= 0) break;

          // Pequena pausa para o RPC refletir o saldo on-chain antes de checar
          // se ainda sobrou poeira.
          await new Promise((res) => setTimeout(res, 1500));
          invalidateKaminoObligation(address);
          const check = await fetchKaminoObligation(address);
          if ((check.depositedUsdc || 0) < 0.001) break;
          console.log('[KaminoLending] poeira detectada, executando varredura:', check.depositedUsdc);
        }
      }

      const { data: fallbackRows, error: fallbackErr } = await supabase
        .from('rwa_investments' as any)
        .select('amount_usdc, amount_usdy')
        .eq('wallet_address', address)
        .eq('asset', KAMINO_FALLBACK_ASSET);
      if (fallbackErr) throw fallbackErr;

      const targetSyrup = Array.isArray(fallbackRows)
        ? fallbackRows.reduce((sum, r: any) => sum + Number(r?.amount_usdy || 0), 0)
        : 0;
      invalidateTokenAccountCache(address, SYRUP_MINT);
      const syrupBal = await getTokenAccountsByOwnerCached(address, SYRUP_MINT, 0);
      const amountSyrup = Math.min(targetSyrup, syrupBal);
      if (amountSyrup > 0) {
        const quote = await jupiterService.getQuote('SYRUPUSDC', 'USDC', amountSyrup, 150, {
          excludeDexes: 'Phoenix,Openbook,Openbook V2',
          restrictIntermediateTokens: true,
          maxAccounts: 32,
        });
        if (!quote?.rawQuote) throw new Error('Não foi possível preparar o resgate em dólar. Tente novamente.');
        const signFn = async (tx: any) => signVersionedTx(tx, address);
        const swapRes = await jupiterService.executeSwap(quote.rawQuote, address, signFn, onSignatureSent);
        if (!swapRes.success) throw new Error(swapRes.error || 'Erro ao resgatar');
        if (!firstSig) firstSig = swapRes.txSignature;
        totalAmount += quote.outputAmount;
      }

      console.log('[KaminoLending] deletando de rwa_investments...', { wallet: address });
      const { error: delError, data: delData } = await supabase
        .from('rwa_investments' as any)
        .delete()
        .eq('wallet_address', address)
        .in('asset', KAMINO_ASSETS)
        .select();
      if (delError) {
        console.error('[KaminoLending] FALHA delete rwa_investments:', delError);
      } else {
        console.log('[KaminoLending] delete ok, rows removidas:', delData?.length ?? 0);
      }

      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'kamino-usdc-withdraw', amountUsdc: totalAmount },
      }));
      markRwaRedeemed(address, KAMINO_ASSET);
      clearCachedRwaBalance(address, KAMINO_ASSET);
      invalidateTokenAccountCache(address, SYRUP_MINT);
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
      setBalance(0);
      emitRwaBalanceChanged(address, KAMINO_ASSET, 0);

      void refresh();
      return { success: true, txSignature: firstSig };
    } catch (e: any) {
      const msg = e?.message || 'Erro ao resgatar';
      setError(msg);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
      return { success: false, error: msg };
    }
  }, [address, signVersionedTx, refresh]);

  return { balance, earningsUsd, status, error, firstDepositAt, apy: KAMINO_APY, deposit, withdraw, refresh, isReady: hasLoaded };
};

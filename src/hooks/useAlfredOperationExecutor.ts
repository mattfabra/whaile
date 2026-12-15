import { assessPriceImpact, formatImpactPct, marketUsdPrice } from "@/lib/swap/priceImpactGuard";
import { alfredCopy, alfredFmt } from '@/lib/i18n/alfredLocale';
import { readStoredLocale, DEFAULT_LOCALE } from '@/lib/i18n/locale';
import { priceStore } from "@/services/crypto/price/priceStore";
/**
 * useAlfredOperationExecutor (v4 — Privy Solana SDK signing)
 * 
 * All signing uses useSolanaSign hook (official Privy Solana hooks).
 */

import { useCallback, useState } from 'react';
import { jupiterService } from '@/services/solana/jupiterService';
import { classicStaking } from '@/services/solana/classicStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import { addLiquidity, type PoolKey } from '@/services/solana/meteoraFarming';
import { addLiquidityToPool, removeLiquidityFromPool, getLiquidityPoolByKey, LIQUIDITY_SOL_BUFFER, type LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import { getZapInPreview, executeZapIn, validateZapInBalance, type ZapSourceToken } from '@/services/solana/meteoraZapIn';
import { buildKaminoDeposit as buildKaminoDepositTx, buildKaminoWithdraw, buildKaminoRepay, sendSignedTx as sendKaminoTransaction } from '@/services/solana/kaminoKtx';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNavigate } from 'react-router-dom';
import { useSolanaSign, type SolanaSignOptions } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { recordPendingLending } from '@/lib/lending/pendingLendingLedger';
import { addLendingBasis, reduceLendingBasis } from '@/lib/lending/lendingBasisLedger';
import { useKaminoLendingPositions } from '@/hooks/lending/useKaminoLendingPositions';
import { VersionedTransaction, Transaction, PublicKey } from '@solana/web3.js';
import { ConfirmationData } from '@/hooks/useAlfredChat';
import { isValidSolanaAddress, sendSolTransfer, sendSplTransfer } from '@/services/solana/solanaTransferService';
import { resolveToken } from '@/services/solana/jupiterTokenCache';
import { useKaminoUsdc } from '@/hooks/rwa/useKaminoUsdc';
import { useOndoUsdyDR } from '@/hooks/rwa/useOndoUsdyDR';
import { useMapleSyrup } from '@/hooks/rwa/useMapleSyrup';
import { useProtectedRwa } from '@/hooks/rwa/useProtectedRwa';
import { usePaxgGold } from '@/hooks/rwa/usePaxgGold';
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { JUPITER_EARN, lendingIntent, jupiterLendingAction } from '@/services/solana/jupiterEarnRules';
import { useMeteoraLiquidity } from '@/hooks/useMeteoraLiquidity';
import { getSolanaConnection } from '@/services/solana/rpc';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';
import { BASKET_BLOCKED_SYMBOLS, THEME_BASKET_MAX_LEGS } from '@/lib/theme/themeBasketCatalog';
import {
  canSpendForBasket,
  maxSpendForBasket,
} from '@/lib/theme/themeBasketSpend';
import {
  buildJitoTipTransaction,
  resolveJitoTipLamports,
  sendJitoBundle,
  sendSignedTransactionsSequentially,
  versionedTxSignature,
  waitForJitoBundle,
} from '@/services/solana/jitoBundle';

const WHAILE_FEE_WALLET = 'remqXNDbFcFy8J69szpv38jYCg6QHfyUXf3cFRuBG9M';
const WHAILE_FEE_RATE = 0; // Taxas temporariamente desativadas — restaurar para 0.001 quando reativar.

/** User-facing executor errors via translate(readStoredLocale()) locale source. */
const execMsg = (pt: string, en: string, vars: Array<string | number> = []) => {
  const locale = readStoredLocale() || DEFAULT_LOCALE;
  return vars.length ? alfredFmt(pt, en, vars, locale) : alfredCopy(pt, en, locale);
};

const SOL_FEE_BUFFER = 0.01;
const SWAP_TIMEOUT_MS = 90000; // 90s — includes signing + send + confirmation

export interface ExecutionResult {
  success: boolean;
  txSignature?: string;
  error?: string;
  actualOutput?: number;
  outputSymbol?: string;
  pending?: boolean;
}

export interface ExecutionCallbacks {
  onSignatureSent?: (txSignature: string) => void;
}

function parseNumeric(input: unknown): number {
  if (input === null || input === undefined) return 0;
  if (typeof input === 'number' && isFinite(input)) return input;
  const str = String(input).trim();
  if (!str) return 0;
  // Match number with optional decimal (comma or dot)
  const numMatch = str.match(/-?\d+(?:[.,]\d+)?/);
  if (!numMatch) return 0;
  const parsed = parseFloat(numMatch[0].replace(',', '.'));
  return isFinite(parsed) ? parsed : 0;
}

function extractBrlBasis(data: ConfirmationData): number | null {
  const details: any = data.details || {};
  const candidates = [details.amountBRL, details.amountBrl, details.totalBRL, details.totalBrl];
  for (const candidate of candidates) {
    if (candidate === null || candidate === undefined || candidate === '') continue;
    const normalized = String(candidate).replace(/R\$|BRL/gi, '').replace(/\s/g, '');
    const value = normalized.includes(',')
      ? Number(normalized.replace(/\./g, '').replace(',', '.').replace(/[^0-9.-]/g, ''))
      : Number(normalized.replace(/[^0-9.-]/g, ''));
    if (Number.isFinite(value) && value > 0) return value;
  }
  return null;
}

function extractAmount(data: ConfirmationData): number {
  if (data.amount && data.amount > 0) return data.amount;
  const d: any = data.details || {};
  // Canonical + alias field names — staking/unstaking use `amountSol`,
  // swaps use `fromAmount`, others may use generic Portuguese names.
  const fields = [
    d.amountSol, d.amountSOL, d.valorSol, d.quantidadeSol, d.solAmount, d.sol,
    d.fromAmount, d.amount, d.amountA, d.tokenAmount,
    d.de, d.from, d.enviado, d.valor, d.value,
    d.quantidade, d.quantity, d.qtd,
    d.depositado, d.investido,
  ];
  for (const val of fields) {
    const n = parseNumeric(val);
    if (n > 0) {
      console.log('[Whaile] extractAmount picked:', val, '→', n);
      return n;
    }
  }
  // Last-resort: scan the human-readable summary for the first number.
  if (data.summary) {
    const summaryNum = parseNumeric(data.summary);
    if (summaryNum > 0) {
      console.log('[Whaile] extractAmount from summary:', data.summary, '→', summaryNum);
      return summaryNum;
    }
  }
  console.warn('[Whaile] extractAmount sources exhausted:', {
    amount: data.amount, amountSol: d.amountSol, amount2: d.amount,
    valor: d.valor, summary: data.summary,
  });
  return 0;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(execMsg(`{0}: operação demorou mais de {1}s`, `{0}: operation took more than {1}s`, [label, ms / 1000]))), ms);
    promise
      .then((v) => { clearTimeout(timer); resolve(v); })
      .catch((e) => { clearTimeout(timer); reject(e); });
  });
}

export function useAlfredOperationExecutor(executorOptions?: SolanaSignOptions) {
  const [isExecuting, setIsExecuting] = useState(false);
  const { address, solBalance, tokens, refreshBalance } = useUnifiedWallet();
  // Native wallet prompt: Kamino operations and transfers to external addresses.
  const { signVersionedTx, signAllVersionedTxs, signLegacyTx, validateSignReady } = useSolanaSign();
  // Operations already confirmed in the whaile confirmation modal (opt-in by the caller).
  const {
    signVersionedTx: confirmedSignVersionedTx,
    signAllVersionedTxs: confirmedSignAllVersionedTxs,
    signLegacyTx: confirmedSignLegacyTx,
  } = useSolanaSign(executorOptions);
  const navigate = useNavigate();
  const kaminoProduct = useOndoUsdyDR(executorOptions);
  const mapleProduct = useMapleSyrup(executorOptions);
  const protectedProduct = useProtectedRwa(executorOptions);
  const goldProduct = usePaxgGold(executorOptions);
  const jupiterProduct = useJupiterEarn(executorOptions);
  const liquidityHook = useMeteoraLiquidity(executorOptions);
  const { positions: kaminoLendingPositions } = useKaminoLendingPositions(address);

  // Shared early-gate: ensures Privy + wallet are ready before showing any
  // "Processando" toast that would otherwise hang waiting for the signer.
  const ensureReady = useCallback((): { ok: true } | { ok: false; error: string } => {
    if (!address) return { ok: false, error: execMsg('Carteira não conectada', 'Wallet not connected') };
    const r = validateSignReady(address);
    if (r.ok === false) return { ok: false, error: r.reason };
    return { ok: true };
  }, [address, validateSignReady]);

  // SWAP
  const executeSwap = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    console.log(`🔍 [AlfredExecutor] Raw confirmation data:`, JSON.stringify(data, null, 2));

    const d = data.details || {};

    const extractToken = (primary: string | undefined, ...fallbacks: (string | undefined)[]): string | undefined => {
      const candidates = [primary, ...fallbacks].filter(Boolean);
      for (const val of candidates) {
        if (!val) continue;
        const str = String(val).trim();
        if (/^[A-Za-z]{2,10}$/.test(str)) return str;
        const match = str.match(/\b([A-Za-z]{2,10})\b/);
        if (match) return match[1];
      }
      return undefined;
    };

    const fromToken = extractToken(data.fromToken, d.fromToken, d.origem, d.from, d.de);
    const toToken = extractToken(data.toToken, d.toToken, d.destino, d.to, d.para);
    const amount = extractAmount(data);

    let finalFrom = fromToken;
    let finalTo = toToken;
    let finalAmount = amount;

    if ((!finalFrom || !finalTo || !finalAmount) && data.summary) {
      const swapMatch = data.summary.match(/(\d+[.,]?\d*)\s*([A-Za-z]{2,10})\s*(?:para||->|to)\s*([A-Za-z]{2,10})/i);
      if (swapMatch) {
        if (!finalAmount || finalAmount <= 0) finalAmount = parseFloat(swapMatch[1].replace(',', '.'));
        if (!finalFrom) finalFrom = swapMatch[2];
        if (!finalTo) finalTo = swapMatch[3];
      }
    }

    if (!finalFrom || !finalTo || !finalAmount || finalAmount <= 0) {
      return { success: false, error: execMsg('Dados insuficientes para executar o swap. Informe origem, destino e valor.', 'Not enough data to run the swap. Provide source, destination and amount.') };
    }

    const tokenAliases: Record<string, string> = {
      'TETHER': 'USDT', 'BITCOIN': 'BTC', 'ETHEREUM': 'ETH', 'SOLANA': 'SOL',
    };
    const fromNorm = tokenAliases[finalFrom.toUpperCase()] || finalFrom.toUpperCase();
    const toNorm = tokenAliases[finalTo.toUpperCase()] || finalTo.toUpperCase();

    // Balance clamp + max-intent sweep
    // If the requested amount is close to the full balance OR the user's intent
    // hints at "tudo/todo/all/max", promote to a full sweep so we never leave
    // dust behind. Otherwise just cap at the current balance.
    const MAX_INTENT_RATIO = 0.95;
    const intentText = `${data.summary || ''} ${JSON.stringify(d || {})}`.toLowerCase();
    const isMaxIntent = /\b(tudo|todo|toda|todos|todas|all|max|máxim|maxim|inteir|100%|full)\b/.test(intentText)
      || Boolean((d as any).max) || Boolean((d as any).sweep) || Boolean((d as any).all);



    const freshBalances = await refreshBalance().catch((err) => {
      console.warn('[AlfredExecutor] Fresh balance check failed:', err);
      return null;
    });
    const liveSolBalance = freshBalances?.solBalance ?? solBalance;
    const liveTokens = freshBalances?.tokens ?? tokens;

    if (fromNorm === 'SOL') {
      const maxSendable = Math.max(0, liveSolBalance - SOL_FEE_BUFFER);
      if (maxSendable <= 0) {
        return { success: false, error: execMsg('Saldo de SOL insuficiente para cobrir taxas de rede.', 'Insufficient SOL balance to cover network fees.') };
      }
      if (isMaxIntent || finalAmount >= maxSendable * MAX_INTENT_RATIO) {
        console.log(`[AlfredExecutor] Max-intent SOL sweep: ${finalAmount} → ${maxSendable} (balance ${liveSolBalance})`);
        finalAmount = maxSendable;
      } else if (finalAmount > maxSendable) {
        finalAmount = maxSendable;
      }
    } else {
      const matchingToken = liveTokens.find(t => (t.symbol || '').toUpperCase() === fromNorm);
      if (matchingToken) {
        if (isMaxIntent || finalAmount >= matchingToken.amount * MAX_INTENT_RATIO) {
          console.log(`[AlfredExecutor] Max-intent ${fromNorm} sweep: ${finalAmount} → ${matchingToken.amount}`);
          finalAmount = matchingToken.amount;
        } else if (finalAmount > matchingToken.amount) {
          finalAmount = matchingToken.amount;
        }
      } else if (isMaxIntent) {
        return { success: false, error: execMsg('Não encontrei saldo de {0} na leitura on-chain atual.', 'I could not find a {0} balance on the current on-chain read.', [fromNorm]) };
      }
    }

    if (finalAmount <= 0) {
      return { success: false, error: execMsg('Saldo de {0} insuficiente.', 'Insufficient {0} balance.', [fromNorm]) };
    }


    console.log(`🐳 [AlfredExecutor] Swap: ${finalAmount} ${fromNorm} → ${toNorm}`);

    let quote;
    try {
      quote = await withTimeout(
        jupiterService.getQuote(fromNorm, toNorm, finalAmount, 50, {
          priority: true,
          userPublicKey: address || undefined,
        }),
        30000,
        execMsg('Cotação', 'Quote'),
      );
    } catch (quoteErr: any) {
      return { success: false, error: quoteErr.message || execMsg('Não foi possível obter cotação para {0} {1}', 'Could not get a quote for {0} {1}', [fromNorm, toNorm]) };
    }

    if (!quote || (quote.source !== 'titan' && !quote.rawQuote)) {
      return { success: false, error: execMsg('Não foi possível obter cotação para {0} {1}. Tente novamente.', 'Could not get a quote for {0} {1}. Please try again.', [fromNorm, toNorm]) };
    }

    {
      const impact = assessPriceImpact({
        priceImpactFraction: quote.priceImpact,
        inputAmount: quote.inputAmount,
        outputAmount: quote.outputAmount,
        inputPriceUsd: marketUsdPrice(priceStore.prices, quote.inputSymbol),
        outputPriceUsd: marketUsdPrice(priceStore.prices, quote.outputSymbol),
        requireAssessment: quote.priceImpact == null || quote.source === 'titan',
      });
      if (impact.level === 'blocked') {
        const detail =
          impact.valueLossPct != null
            ? `perda estimada de ${formatImpactPct(impact.valueLossPct)} vs. mercado`
            : impact.impactPct > 0
              ? execMsg('impacto de preço de {0}', 'price impact of {0}', [formatImpactPct(impact.impactPct)])
              : execMsg('impacto de preço indisponível nesta rota', 'price impact unavailable on this route');
        return {
          success: false,
          error: execMsg('Swap bloqueado pela trava de segurança ({0}). O par está sem liquidez suficiente no momento.', 'Swap blocked by the safety lock ({0}). This pair lacks enough liquidity right now.', [detail]),
        };
      }
    }

    console.log(`🐳 [AlfredExecutor] Quote: ${quote.inputAmount} ${quote.inputSymbol} → ${quote.outputAmount} ${quote.outputSymbol}`);

    const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
      try {
        return await confirmedSignVersionedTx(tx, address);
      } catch (signErr: any) {
        if (signErr.message?.includes('cancelada') || signErr.message?.includes('rejected')) {
          throw new Error(execMsg('Transação cancelada pelo usuário', 'Transaction cancelled by the user'));
        }
        throw new Error(execMsg('Erro ao assinar: {0}', 'Signing error: {0}', [signErr.message || execMsg('Tente novamente', 'Please try again')]));
      }
    };

    // Capture signature as soon as it's sent so we can propagate it even
    // if confirmation later fails or times out (UI shows Solscan link).
    let lastSignature: string | undefined;

    let result;
    try {
      // No outer withTimeout — jupiterService.executeSwap already has a 60s
      // confirmation poll with graceful "sent but unconfirmed" fallback.
      // A second timeout here only cuts off legitimate confirmations and
      // leaves the toast stuck.
      result = await jupiterService.executeSwap(quote, address, signTransaction, (sig) => {
        lastSignature = sig;
        try { cb?.onSignatureSent?.(sig); } catch (e) { console.warn('[AlfredExecutor] onSignatureSent callback error:', e); }
      });
    } catch (execErr: any) {
      return { success: false, error: execErr.message || execMsg('Transação falhou', 'Transaction failed'), txSignature: lastSignature };
    }

    if (!result.success) return { success: false, error: result.error || execMsg('Transação falhou', 'Transaction failed'), txSignature: result.txSignature || lastSignature };

    console.log(`✅ [AlfredExecutor] Swap confirmed: ${result.txSignature}`);

    try {
      const { data: { user: supaUser } } = await supabase.auth.getUser();
      if (supaUser) {
        await supabase.from('whaile_fees').insert({
          wallet_address: address, feature: 'alfred_swap',
          fee_amount: finalAmount * WHAILE_FEE_RATE, fee_token: fromNorm,
          tx_hash: result.txSignature || null,
        });
        await supabase.from('transactions').insert({
          user_id: supaUser.id, transaction_type: 'swap' as const,
          from_asset: fromNorm, to_asset: toNorm,
          from_amount: quote.inputAmount, to_amount: quote.outputAmount,
          tx_hash: result.txSignature || null, status: 'confirmed' as const,
          metadata: {
            source: 'alfred_chat',
            aggregator: quote.source || 'jupiter',
            priceImpact: quote.priceImpact,
            fee: quote.fee,
            route: quote.route,
          },
        });
      }
    } catch (e) { console.warn('[AlfredExecutor] DB save failed:', e); }

    const refreshAfterSwap = () => {
      void refreshBalance();
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { timestamp: Date.now(), source: 'alfred-swap', fromCrypto: fromNorm, toCrypto: toNorm, fromAmount: quote.inputAmount, toAmount: quote.outputAmount }
      }));
    };
    refreshAfterSwap();
    setTimeout(refreshAfterSwap, 1500);
    setTimeout(refreshAfterSwap, 9000);

    return { success: true, txSignature: result.txSignature, actualOutput: quote.outputAmount, outputSymbol: toNorm };
  }, [address, confirmedSignVersionedTx, solBalance, tokens, refreshBalance]);

  /**
   * Cesta temática: quote all → build Jupiter txs → tip → signAll once → Jito sendBundle.
   * Max THEME_BASKET_MAX_LEGS (4) so tip fits in the 5-tx Jito limit.
   * If the bundle does not land, already-signed swaps are sent sequentially (no tip).
   */
  const executeThemeBasket = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }
    if (!address) return { success: false, error: execMsg('Carteira não conectada', 'Wallet not connected') };

    let legs: Array<{ symbol: string; mint?: string; weightPct?: number; fromAmount?: number; usdcAmount?: number }> = [];
    try {
      const raw = data.details?.legsJson;
      legs = raw ? JSON.parse(String(raw)) : [];
    } catch {
      return { success: false, error: execMsg('Não consegui ler as pernas da cesta.', 'Could not read the basket legs.') };
    }
    if (!Array.isArray(legs) || !legs.length) {
      return { success: false, error: execMsg('Cesta sem pernas válidas.', 'Basket has no valid legs.') };
    }
    if (legs.length > THEME_BASKET_MAX_LEGS) {
      return {
        success: false,
        error: execMsg('Cesta atômica aceita no máximo {0} ativos (limite Jito + tip).', 'Atomic basket accepts at most {0} assets (Jito + tip limit).', [THEME_BASKET_MAX_LEGS]),
      };
    }
    if (legs.some((l) => BASKET_BLOCKED_SYMBOLS.has(String(l.symbol || '')))) {
      return { success: false, error: execMsg('Um dos ativos da cesta está bloqueado por liquidez/impacto.', 'One basket asset is blocked by liquidity/impact.') };
    }

    const fromToken = String(data.fromToken || data.details?.pagarCom || 'USDC').trim();
    const fromMint = String(data.details?.fromMint || '').trim() || undefined;
    if (!fromToken) return { success: false, error: execMsg('Moeda de pagamento da cesta ausente.', 'Basket payment token is missing.') };

    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i]!;
      const amount = Number(leg.fromAmount ?? leg.usdcAmount);
      const to = String(leg.symbol || '').trim();
      if (!(amount > 0) || !to) {
        return { success: false, error: execMsg('Perna {0} inválida.', 'Leg {0} is invalid.', [i + 1]) };
      }
      if (to.toUpperCase() === fromToken.toUpperCase()) {
        return { success: false, error: execMsg('Perna {0}: origem e destino iguais ({1}).', 'Leg {0}: source and destination are the same ({1}).', [i + 1, to]) };
      }
    }

    const fresh = await refreshBalance().catch(() => null);
    const liveSol = fresh?.solBalance ?? solBalance;
    const liveTokens = fresh?.tokens ?? tokens;
    const totalFrom = legs.reduce((a, l) => {
      const amt = Number(l.fromAmount ?? l.usdcAmount);
      return a + (Number.isFinite(amt) && amt > 0 ? amt : 0);
    }, 0);
    const maxSpend = maxSpendForBasket(fromToken, fromMint, liveSol, liveTokens || []);
    if (!canSpendForBasket(totalFrom, maxSpend, true)) {
      return {
        success: false,
        error: maxSpend > 0
          ? execMsg('{0} insuficiente para a cesta (precisa ~{1}, disponível {2}).', 'Insufficient {0} for the basket (needs ~{1}, available {2}).', [fromToken, totalFrom.toFixed(4), maxSpend.toFixed(4)])
          : execMsg('Saldo de {0} indisponível — cesta bloqueada.', '{0} balance unavailable — basket blocked.', [fromToken]),
      };
    }

    const tipLamports = await resolveJitoTipLamports();
    const tipSol = tipLamports / 1e9;
    // Priority fees + tip + base fees across legs (buffer already in maxSpend for SOL pay).
    const minSolForFees = tipSol + 0.005 * legs.length;
    if (!(liveSol >= minSolForFees)) {
      return {
        success: false,
        error: execMsg('SOL insuficiente para tip Jito e taxas da cesta (precisa ~{0} SOL).', 'Insufficient SOL for Jito tip and basket fees (needs ~{0} SOL).', [minSolForFees.toFixed(4)]),
      };
    }

    // 1) Quote all legs with Jupiter only (need wire quote for batch build).
    type LegQuote = { to: string; amount: number; quote: NonNullable<Awaited<ReturnType<typeof jupiterService.getQuote>>> };
    const quoted: LegQuote[] = [];
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i]!;
      const amount = Number(leg.fromAmount ?? leg.usdcAmount);
      const to = String(leg.symbol || '').trim();
      let quote;
      try {
        quote = await jupiterService.getQuote(fromToken, to, amount, 50, {
          priority: true,
          jupiterOnly: true,
          userPublicKey: address,
        });
      } catch (quoteErr: any) {
        return {
          success: false,
          error: execMsg('Cotação da perna {0}/{1} ({2}): {3}', 'Quote for leg {0}/{1} ({2}): {3}', [i + 1, legs.length, to, quoteErr?.message || execMsg('falhou', 'failed')]),
        };
      }
      if (!quote?.rawQuote) {
        return { success: false, error: execMsg('Sem cotação Jupiter para {0} → {1}.', 'No Jupiter quote for {0} → {1}.', [fromToken, to]) };
      }
      const impact = assessPriceImpact({
        priceImpactFraction: quote.priceImpact,
        requireAssessment: quote.priceImpact == null || quote.source === 'titan',
      });
      if (impact.level === 'blocked') {
        return {
          success: false,
          error:
            quote.priceImpact == null
              ? execMsg('Perna {0} bloqueada: impacto de preço indisponível.', 'Leg {0} blocked: price impact unavailable.', [to])
              : execMsg('Perna {0} bloqueada: impacto {1}.', 'Leg {0} blocked: impact {1}.', [to, formatImpactPct(impact.impactPct)]),
        };
      }
      quoted.push({ to, amount, quote });
    }

    // 2) Build unsigned swap txs (defer shared blockhash).
    const swapTxs: VersionedTransaction[] = [];
    for (let i = 0; i < quoted.length; i++) {
      const { to, quote } = quoted[i]!;
      const built = await jupiterService.buildSwapTransaction(quote, address, {
        refreshBlockhash: false,
      });
      if (built.ok === false) {
        return {
          success: false,
          error: execMsg('Montagem da perna {0}/{1} ({2}): {3}', 'Building leg {0}/{1} ({2}): {3}', [i + 1, quoted.length, to, built.error]),
        };
      }
      swapTxs.push(built.transaction);
    }

    // 3) Shared fresh blockhash + tip tx.
    const connection = getSolanaConnection();
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    for (const tx of swapTxs) {
      tx.message.recentBlockhash = blockhash;
    }

    let tipTx: VersionedTransaction;
    try {
      tipTx = await buildJitoTipTransaction({
        payer: new PublicKey(address),
        recentBlockhash: blockhash,
        tipLamports,
      });
    } catch (tipErr: any) {
      return { success: false, error: tipErr?.message || execMsg('Não foi possível montar o tip Jito.', 'Could not build the Jito tip.') };
    }

    const unsignedBundle = [...swapTxs, tipTx];

    // 4) One wallet approval for all txs (swap legs + tip).
    let signedBundle: VersionedTransaction[];
    try {
      signedBundle = await confirmedSignAllVersionedTxs(unsignedBundle, address);
    } catch (signErr: any) {
      return {
        success: false,
        error: signErr?.message || execMsg('Assinatura da cesta cancelada ou falhou.', 'Basket signature cancelled or failed.'),
      };
    }
    if (signedBundle.length !== unsignedBundle.length) {
      return { success: false, error: execMsg('Assinatura incompleta da cesta.', 'Incomplete basket signature.') };
    }

    const signedSwaps = signedBundle.slice(0, swapTxs.length);
    const primarySig = versionedTxSignature(signedSwaps[0]!);
    try { cb?.onSignatureSent?.(primarySig); } catch { /* ignore */ }

    // 5) Prefer atomic Jito bundle; fall back to sequential send of swaps only.
    let lastSig = primarySig;
    let landedViaJito = false;
    try {
      const bundleId = await sendJitoBundle(signedBundle);
      console.log('[AlfredExecutor] Theme basket Jito bundle', bundleId);
      const wait = await waitForJitoBundle({
        bundleId,
        primarySignature: primarySig,
        connection,
        timeoutMs: 45_000,
      });
      if (wait.landed) {
        landedViaJito = true;
        lastSig = primarySig;
      } else {
        console.warn('[AlfredExecutor] Jito bundle did not land:', wait.error);
      }
    } catch (jitoErr) {
      console.warn('[AlfredExecutor] Jito sendBundle failed:', jitoErr);
    }

    if (!landedViaJito) {
      console.log('[AlfredExecutor] Falling back to sequential send of signed swaps');
      const seq = await sendSignedTransactionsSequentially(
        connection,
        signedSwaps,
        (sig) => {
          lastSig = sig;
          try { cb?.onSignatureSent?.(sig); } catch { /* ignore */ }
        },
        { blockhash, lastValidBlockHeight },
      );
      if (!seq.success) {
        return {
          success: false,
          error: seq.error || execMsg('Falha ao enviar pernas da cesta.', 'Failed to send basket legs.'),
          txSignature: seq.lastSignature || lastSig,
        };
      }
      lastSig = seq.lastSignature || lastSig;
    }

    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { timestamp: Date.now(), source: 'alfred-theme-basket' },
    }));
    void refreshBalance();
    return {
      success: true,
      txSignature: lastSig,
      outputSymbol: legs.map((l) => l.symbol).join('+'),
    };
  }, [address, ensureReady, refreshBalance, confirmedSignAllVersionedTxs, solBalance, tokens]);

  const executeStaking = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: execMsg('Valor inválido para staking', 'Invalid staking amount') };

    // Pre-validation: SOL balance must cover deposit + fee buffer
    const requiredSol = amount + SOL_FEE_BUFFER;
    if (solBalance < requiredSol) {
      const maxStakable = Math.max(0, solBalance - SOL_FEE_BUFFER);
      return {
        success: false,
        error: execMsg('Saldo de SOL insuficiente: você tem {0} SOL e precisa de {1} SOL ({2} do staking + {3} reservados para taxa de rede). Máximo possível: {4} SOL.', 'Insufficient SOL: you have {0} SOL and need {1} SOL ({2} for staking + {3} reserved for network fees). Max possible: {4} SOL.', [solBalance.toFixed(4), requiredSol.toFixed(4), amount.toFixed(4), SOL_FEE_BUFFER.toFixed(3), maxStakable.toFixed(4)]),
      };
    }

    // Prefer explicit stakingType field, fall back to string match for synonyms.
    const d: any = data.details || {};
    const explicitType = String(d.stakingType || '').toLowerCase();
    const haystack = `${JSON.stringify(d).toLowerCase()} ${(data.summary || '').toLowerCase()}`;
    const isPremium = explicitType === 'premium' || explicitType === 'jito' || explicitType === 'jitosol'
      || (explicitType !== 'classic' && explicitType !== 'classico' && explicitType !== 'clássico'
          && explicitType !== 'solblaze' && explicitType !== 'bsol'
          && (haystack.includes('premium') || haystack.includes('jito')));

    const connection = getSolanaConnection();
    const versionedSign = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
      return await confirmedSignVersionedTx(tx, address);
    };

    console.log(`🐳 [AlfredExecutor] Staking ${amount} SOL (${isPremium ? 'Jito' : 'SolBlaze'})`);

    const stakingService = isPremium ? jitoStaking : classicStaking;

    // Capture signature so timeouts can still hand the user a Solscan link
    let lastSignature: string | undefined;
    const onSig = (sig: string) => {
      lastSignature = sig;
      try { cb?.onSignatureSent?.(sig); } catch (e) { console.warn('[AlfredExecutor] staking onSignatureSent cb error:', e); }
    };

    let txId: string;
    try {
      txId = await stakingService.deposit(connection, versionedSign, address, amount, onSig);
    } catch (stakeErr: any) {
      if (stakeErr?.message?.includes('cancelada') || stakeErr?.message?.includes('rejected') || stakeErr?.message?.includes('cancelled')) {
        return { success: false, error: execMsg('Transação cancelada pelo usuário', 'Transaction cancelled by the user'), txSignature: lastSignature };
      }
      // If signature was already broadcast, surface as a "timeout-like" result so the
      // chat layer can show "Enviada — confirmação pendente" with a Solscan link
      // instead of a hard-failed toast.
      return { success: false, error: stakeErr?.message || execMsg('Staking falhou', 'Staking failed'), txSignature: lastSignature };
    }

    try {
      const rate = await stakingService.getExchangeRate(connection);
      await supabase.from('staking_deposits').insert({
        wallet_address: address, amount_sol: amount,
        type: isPremium ? 'premium' : 'classic', exchange_rate: rate,
        amount_brl: extractBrlBasis(data),
      });
    } catch (e) { console.warn('[AlfredExecutor] Staking DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-staking' } }));
    return { success: true, txSignature: txId, actualOutput: amount, outputSymbol: isPremium ? 'jitoSOL' : 'bSOL' };
  }, [address, confirmedSignVersionedTx, solBalance]);

  // UNSTAKING (Resgate)
  const executeUnstaking = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d = data.details || {};
    const detailsStr = JSON.stringify(d).toLowerCase();
    const summaryStr = (data.summary || '').toLowerCase();
    const haystack = `${detailsStr} ${summaryStr}`;

    // Determine staking type
    const explicitType = String((d as any).stakingType || '').toLowerCase();
    const isPremium = explicitType === 'premium'
      || (explicitType !== 'classic' && (haystack.includes('premium') || haystack.includes('jito')));
    const type: 'classic' | 'premium' = isPremium ? 'premium' : 'classic';
    const stakingService = isPremium ? jitoStaking : classicStaking;

    const fullWithdraw = (d as any).fullWithdraw === true
      || /\b(tudo|total|100\s*%|completo|integral)\b/i.test(`${detailsStr} ${summaryStr}`);

    const connection = getSolanaConnection();

    // Always fetch on-chain balance first
    let balance: { tokenBalance: number; solEquivalent: number } = { tokenBalance: 0, solEquivalent: 0 };
    let rate = type === 'premium' ? 1.03 : 1.02;
    try {
      balance = await stakingService.getBalance(connection, address);
      rate = await stakingService.getExchangeRate(connection);
    } catch (e) {
      console.warn('[AlfredExecutor] unstaking getBalance failed:', e);
    }

    if (!balance.solEquivalent || balance.solEquivalent <= 0) {
      return { success: false, error: execMsg('Você não tem posição de staking {0} ativa.', 'You do not have an active {0} staking position.', [type === 'premium' ? 'premium' : execMsg('clássico', 'classic')]) };
    }

    // Block dust positions outright (aligned with on-chain MIN_LAMPORTS = 0.001 SOL)
    if (balance.solEquivalent < 0.001) {
      return {
        success: false,
        error: execMsg('Sua posição é muito pequena para resgatar via swap (mínimo ~0.001 SOL). Esse valor é considerado dust e não compensa o custo de rede.', 'Your position is too small to withdraw via swap (min ~0.001 SOL). That amount is dust and is not worth the network cost.'),
      };
    }

    let amountSol = extractAmount(data);
    let tokenAmount: number | undefined;
    let exactSolOut = false;
    let effectiveFullWithdraw = fullWithdraw;

    if (effectiveFullWithdraw || !amountSol || amountSol <= 0) {
      // No amount or explicit "tudo/total" full withdraw using raw on-chain tokenBalance
      effectiveFullWithdraw = true;
      amountSol = balance.solEquivalent;
      tokenAmount = balance.tokenBalance;
      console.log('[AlfredExecutor] Full withdraw — using on-chain tokenBalance:', tokenAmount);
    } else if (amountSol >= balance.solEquivalent) {
      // Requested ≥ balance cap and treat as full withdraw
      console.log('[AlfredExecutor] Requested', amountSol, '≥ balance', balance.solEquivalent, '— full withdraw');
      amountSol = balance.solEquivalent;
      tokenAmount = balance.tokenBalance;
      effectiveFullWithdraw = true;
    } else if ((balance.solEquivalent - amountSol) < 0.001) {
      // Residual after partial would be dust promote to full withdraw to zero out cleanly
      console.log('[AlfredExecutor] Residual would be dust (', balance.solEquivalent - amountSol, 'SOL) — promoting to full withdraw');
      amountSol = balance.solEquivalent;
      tokenAmount = balance.tokenBalance;
      effectiveFullWithdraw = true;
    } else {
      // True partial withdraw — use ExactOut so the user receives EXACTLY amountSol
      // and the Jupiter quote determines the precise jitoSOL/bSOL to burn (no dust left).
      exactSolOut = true;
      tokenAmount = undefined;
      console.log('[AlfredExecutor] Partial withdraw via ExactOut — amountSol:', amountSol);
    }

    const versionedSign = async (tx: VersionedTransaction): Promise<VersionedTransaction> =>
      await confirmedSignVersionedTx(tx, address);

    const wantDelayed = (d as any).delayed === true || (d as any).unstakeMode === 'delayed_pool'
      || /\b(espera|cooldown|desativ|epoch|sem\s+slippage|unstake\s+lento|resgatar?\s+com\s+espera)\b/i.test(haystack);

    console.log(`🐳 [AlfredExecutor] Unstaking ${amountSol} SOL (${type}) tokenAmount=${tokenAmount ?? 'n/a'} exactOut=${exactSolOut} delayed=${wantDelayed}`);

    let txId: string;
    let lastSignature: string | undefined;
    const onSig = (sig: string) => {
      lastSignature = sig;
      try { cb?.onSignatureSent?.(sig); } catch (e) { console.warn('[AlfredExecutor] unstaking onSignatureSent cb error:', e); }
    };
    try {
      if (wantDelayed) {
        const { startDelayedUnstake } = await import('@/services/solana/stakePoolDelayedUnstake');
        const poolTokens = tokenAmount ?? (amountSol / Math.max(rate, 1e-9));
        const delayed = await startDelayedUnstake({
          connection,
          product: type,
          wallet: address,
          poolTokenAmount: poolTokens,
          signLegacy: (tx) => confirmedSignLegacyTx(tx, address),
          onSignatureSent: onSig,
        });
        txId = delayed.signature;
        return {
          success: true,
          txSignature: txId,
          actualOutput: amountSol,
          outputSymbol: execMsg('SOL (em espera)', 'SOL (pending)'),
          pending: true,
        };
      }
      txId = await stakingService.withdraw(connection, versionedSign, address, amountSol, undefined, tokenAmount, exactSolOut, undefined, onSig);
    } catch (unstakeErr: any) {
      if (unstakeErr?.message?.includes('cancelada') || unstakeErr?.message?.includes('rejected') || unstakeErr?.message?.includes('cancelled')) {
        return { success: false, error: execMsg('Transação cancelada pelo usuário', 'Transaction cancelled by the user'), txSignature: lastSignature };
      }
      return { success: false, error: unstakeErr?.message || execMsg('Resgate falhou', 'Withdrawal failed'), txSignature: lastSignature };
    }

    // Subtract stored deposit (mirror useSolanaStaking pattern)
    try {
      await supabase.from('staking_deposits').insert({
        wallet_address: address,
        type,
        amount_sol: -amountSol,
        exchange_rate: 1,
      });
    } catch (e) { console.warn('[AlfredExecutor] Unstaking DB subtract failed:', e); }

    // Record transaction history
    try {
      const { data: { user: supaUser } } = await supabase.auth.getUser();
      if (supaUser) {
        await supabase.from('transactions').insert({
          user_id: supaUser.id,
          transaction_type: 'unstake' as const,
          from_asset: type === 'premium' ? 'jitoSOL' : 'bSOL',
          to_asset: 'SOL',
          from_amount: amountSol,
          to_amount: amountSol,
          tx_hash: txId || null,
          status: 'confirmed' as const,
          metadata: { source: 'alfred_chat', stakingType: type, fullWithdraw: effectiveFullWithdraw },
        });
      }
    } catch (e) { console.warn('[AlfredExecutor] Unstaking tx log failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { timestamp: Date.now(), source: 'alfred-unstaking', stakingType: type }
    }));

    return { success: true, txSignature: txId, actualOutput: amountSol, outputSymbol: 'SOL' };
  }, [address, confirmedSignVersionedTx, confirmedSignLegacyTx]);

  // FARMING
  const executeFarming = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: execMsg('Valor inválido para farming', 'Invalid farming amount') };

    const detailsStr = JSON.stringify(data.details || {}).toLowerCase();
    const poolMatch = detailsStr.match(/(sol\/usdc|sol\/usdt|usdt\/usdc|btc\/usdc|eth\/usdc)/i);
    const poolKey = poolMatch ? poolMatch[1].toUpperCase().replace('BTC', 'Bitcoin').replace('ETH', 'Ethereum') as PoolKey : 'SOL/USDC' as PoolKey;

    const legacySign = async (tx: Transaction): Promise<Transaction> => confirmedSignLegacyTx(tx, address);
    const amountA = data.details?.amountA ? parseFloat(String(data.details.amountA)) : amount / 2;
    const amountB = data.details?.amountB ? parseFloat(String(data.details.amountB)) : amount / 2;

    const result = await addLiquidity(legacySign, address, poolKey, amountA, amountB);
    if (!result.success) return { success: false, error: result.error || execMsg('Farming falhou', 'Farming failed') };

    try {
      await supabase.from('farming_deposits').insert({
        wallet_address: address, pool: poolKey, amount_token_a: amountA, amount_token_b: amountB,
      });
    } catch (e) { console.warn('[AlfredExecutor] Farming DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-farming' } }));
    return { success: true, txSignature: result.txHash, actualOutput: amount, outputSymbol: poolKey };
  }, [address, confirmedSignLegacyTx]);

  // LIQUIDEZ (adicionar)
  const executeLiquidez = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const detailsStr = JSON.stringify(d).toLowerCase();
    const summaryStr = (data.summary || '').toLowerCase();
    const haystack = `${detailsStr} ${summaryStr}`;

    // Resolve pool key
    const poolKeyRaw = String(d.poolKey || d.pool || d.par || '').trim();
    const normalized = poolKeyRaw
      .replace(/btc/i, 'Bitcoin').replace(/eth/i, 'Ethereum')
      .replace(/\s+/g, '').toUpperCase();
    const poolMatch = haystack.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol|btc\/usdc|btc\/sol|eth\/usdc|eth\/sol)/i);
    const candidate = (normalized || (poolMatch ? poolMatch[1] : ''))
      .replace(/BTC/i, 'Bitcoin').replace(/ETH/i, 'Ethereum').toUpperCase()
      .replace('BITCOIN', 'Bitcoin').replace('ETHEREUM', 'Ethereum');
    const poolKey = (candidate || 'SOL/USDT') as LiquidityPoolKey;

    const pool = getLiquidityPoolByKey(poolKey);
    if (!pool) return { success: false, error: execMsg('Par de liquidez "{0}" não encontrado.', 'Liquidity pair "{0}" not found.', [poolKey]) };

    // Detect 1-coin (zap-in) vs 2-coin (legacy) flow
    // If the AI provided BOTH amountA and amountB explicitly, use legacy path.
    const hasExplicitAB = d.amountA && d.amountB
      && parseFloat(String(d.amountA)) > 0
      && parseFloat(String(d.amountB)) > 0;

    // ZAP-IN PATH (single source token)
    if (!hasExplicitAB) {
      // Resolve source token (default to SOL when ambiguous)
      const sourceRaw = String(d.sourceToken || d.source || d.pagarCom || d.payWith || '').toUpperCase().trim();
      let source: ZapSourceToken = 'SOL';
      if (sourceRaw === 'USDC') source = 'USDC';
      else if (sourceRaw === 'USDT') source = 'USDT';
      else if (sourceRaw === 'SOL') source = 'SOL';
      else {
        // Auto-pick: if pool side is SOL, default SOL; else USDC; else USDT
        if (pool.tokenA.symbol === 'SOL' || pool.tokenB.symbol === 'SOL') source = 'SOL';
        else source = 'USDC';
      }

      // Resolve source amount in source-token units.
      // Priority: explicit amountToken > extractAmount (when source unit is implied by summary).
      let sourceAmount = 0;
      if (d.amountToken) sourceAmount = parseNumeric(d.amountToken);
      if (!sourceAmount) sourceAmount = extractAmount(data);
      if (!sourceAmount || sourceAmount <= 0) {
        return { success: false, error: execMsg('Valor inválido para liquidez. Diga, por exemplo: "adicionar 0.05 SOL no par SOL/USDC".', 'Invalid liquidity amount. For example: "add 0.05 SOL to the SOL/USDC pair".') };
      }

      // Read on-chain SPL balances for stablecoins
      const usdcTok = tokens.find(t => (t.symbol || '').toUpperCase() === 'USDC');
      const usdtTok = tokens.find(t => (t.symbol || '').toUpperCase() === 'USDT');
      const usdcBal = usdcTok?.amount ?? 0;
      const usdtBal = usdtTok?.amount ?? 0;

      // Pre-validation BEFORE any signing
      const validation = validateZapInBalance(source, sourceAmount, solBalance, usdcBal, usdtBal);
      if (!validation.ok) {
        return { success: false, error: validation.error || execMsg('Saldo insuficiente para esta operação.', 'Insufficient balance for this operation.') };
      }

      // Build preview (also catches missing Jupiter routes BEFORE signing)
      const preview = await getZapInPreview(
        { tokenA: pool.tokenA, tokenB: pool.tokenB },
        source,
        sourceAmount,
      );
      const blocking = preview.warnings.filter(w => /não foi possível|falha ao cotar/i.test(w));
      if (blocking.length > 0) {
        return { success: false, error: execMsg('Não foi possível preparar a operação: {0}', 'Could not prepare the operation: {0}', [blocking.join(' • ')]) };
      }

      console.log(`🐳 [AlfredExecutor] Liquidez zap-in ${sourceAmount} ${source} → ${poolKey}`);

      const versionedSign = async (tx: VersionedTransaction): Promise<VersionedTransaction> =>
        await confirmedSignVersionedTx(tx, address);
      const legacySign = async (tx: Transaction): Promise<Transaction> => confirmedSignLegacyTx(tx, address);

      const zapResult = await executeZapIn({
        walletAddress: address,
        poolKey,
        source,
        sourceAmount,
        swapAQuote: preview.swapAQuote,
        swapBQuote: preview.swapBQuote,
        signVersionedTx: versionedSign,
        signLegacyTx: legacySign,
        onSignatureSent: (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} },
      });

      if (!zapResult.success) {
        return { success: false, error: zapResult.error || execMsg('Adição de liquidez falhou', 'Adding liquidity failed') };
      }

      try {
        await supabase.from('farming_deposits').insert({
          wallet_address: address, pool: `liq-${poolKey}`,
          amount_token_a: zapResult.amountADeposited, amount_token_b: zapResult.amountBDeposited,
          amount_brl: extractBrlBasis(data),
        });
      } catch (e) { console.warn('[AlfredExecutor] Liquidez DB save failed:', e); }

      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-liquidez' } }));
      const lastTx = zapResult.txHashes[zapResult.txHashes.length - 1];
      return { success: true, txSignature: lastTx, actualOutput: sourceAmount, outputSymbol: poolKey };
    }

    // LEGACY 2-COIN PATH (both amounts explicit)
    const amountA = parseFloat(String(d.amountA));
    const amountB = parseFloat(String(d.amountB));

    // Pre-validate SOL buffer for fees + check token balances
    if (solBalance < LIQUIDITY_SOL_BUFFER) {
      return {
        success: false,
        error: execMsg('Você precisa de pelo menos {0} SOL livre na carteira para a taxa de rede e o aluguel da posição. Saldo atual: {1} SOL.', 'You need at least {0} free SOL in the wallet for network fees and position rent. Current balance: {1} SOL.', [LIQUIDITY_SOL_BUFFER.toFixed(3), solBalance.toFixed(4)]),
      };
    }
    const symA = pool.tokenA.symbol.toUpperCase();
    const symB = pool.tokenB.symbol.toUpperCase();
    const balA = symA === 'SOL' ? solBalance - LIQUIDITY_SOL_BUFFER : (tokens.find(t => (t.symbol || '').toUpperCase() === symA)?.amount ?? 0);
    const balB = symB === 'SOL' ? solBalance - LIQUIDITY_SOL_BUFFER : (tokens.find(t => (t.symbol || '').toUpperCase() === symB)?.amount ?? 0);
    if (amountA > balA) {
      return { success: false, error: execMsg('Saldo de {0} insuficiente: tem {1}, precisa de {2}.', 'Insufficient {0} balance: have {1}, need {2}.', [pool.tokenA.displayName, balA.toFixed(4), amountA.toFixed(4)]) };
    }
    if (amountB > balB) {
      return { success: false, error: execMsg('Saldo de {0} insuficiente: tem {1}, precisa de {2}.', 'Insufficient {0} balance: have {1}, need {2}.', [pool.tokenB.displayName, balB.toFixed(4), amountB.toFixed(4)]) };
    }

    const legacySign = async (tx: Transaction): Promise<Transaction> => confirmedSignLegacyTx(tx, address);
    const result = await addLiquidityToPool(legacySign, address, poolKey, amountA, amountB, (sig) => {
      try { cb?.onSignatureSent?.(sig); } catch (_) {}
    });
    if (!result.success) return { success: false, error: result.error || execMsg('Liquidez falhou', 'Liquidity failed') };

    try {
      await supabase.from('farming_deposits').insert({
        wallet_address: address, pool: `liq-${poolKey}`, amount_token_a: amountA, amount_token_b: amountB,
        amount_brl: extractBrlBasis(data),
      });
    } catch (e) { console.warn('[AlfredExecutor] Liquidez DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-liquidez' } }));
    return { success: true, txSignature: result.txHash, actualOutput: amountA + amountB, outputSymbol: poolKey };
  }, [address, confirmedSignLegacyTx, confirmedSignVersionedTx, solBalance, tokens]);

  // LIQUIDEZ RESGATE
  const executeLiquidezResgate = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const detailsStr = JSON.stringify(d).toLowerCase();
    const summaryStr = (data.summary || '').toLowerCase();
    const haystack = `${detailsStr} ${summaryStr}`;

    const poolKeyRaw = String(d.poolKey || d.pool || d.par || '').trim();
    const normalized = poolKeyRaw
      .replace(/btc/i, 'Bitcoin').replace(/eth/i, 'Ethereum')
      .replace(/\s+/g, '').toUpperCase();
    const poolMatch = haystack.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol|btc\/usdc|btc\/sol|eth\/usdc|eth\/sol)/i);
    const candidate = (normalized || (poolMatch ? poolMatch[1] : ''))
      .replace(/BTC/i, 'Bitcoin').replace(/ETH/i, 'Ethereum').toUpperCase()
      .replace('BITCOIN', 'Bitcoin').replace('ETHEREUM', 'Ethereum');

    if (!candidate) {
      return { success: false, error: execMsg('Não identifiquei o par para resgatar. Diga, por exemplo: "resgatar liquidez do par SOL/USDC".', 'I could not identify the pair to withdraw. For example: "withdraw liquidity from SOL/USDC".') };
    }
    const poolKey = candidate as LiquidityPoolKey;

    // Reusa o withdraw canônico do hook: limpa userDeposits, onChainPositions,
    // caches (memória/localStorage/sessionStorage), marca recentlyWithdrawn e
    // deleta linhas do Supabase com pattern .like — mesmo caminho da UI direta.
    const ok = await liquidityHook.withdraw(poolKey);
    if (!ok) return { success: false, error: execMsg('Resgate de liquidez falhou', 'Liquidity withdrawal failed') };

    const signature = liquidityHook.getLastWithdrawSignature?.() || undefined;
    if (signature) cb?.onSignatureSent?.(signature);

    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { timestamp: Date.now(), source: 'alfred-liquidez-resgate', poolKey },
    }));
    return { success: true, txSignature: signature, outputSymbol: poolKey };
  }, [liquidityHook]);

  // RENDA REAL — invest
  // Executa o depósito on-chain diretamente via os hooks dos produtos.
  // Sem redirecionar para /earn — assinatura ocorre via Privy na mesma página.
  const executeRendaReal = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    let amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: execMsg('Valor inválido para Renda Real', 'Invalid Real Yield amount') };

    const d: any = data.details || {};
    const productKey = String(d.product || d.productKey || '').toLowerCase();
    const haystack = `${JSON.stringify(d).toLowerCase()} ${(data.summary || '').toLowerCase()}`;

    if (productKey === JUPITER_EARN.key) {
      return jupiterProduct.execute('deposit', String(d.amount ?? ''), cb?.onSignatureSent);
    }

    const isProtected = productKey === 'protected' || /protegid|protected/.test(haystack);
    const isGold = !isProtected && (
      productKey === 'gold' || productKey === 'paxg' || productKey === 'ouro'
      || /\b(ouro|paxg|gold|ouro digital|paxos gold)\b/.test(haystack)
    );
    const isMaple = !isProtected && !isGold && (productKey === 'maple' || /maple|syrup|renda fixa americana|cr[ée]dito privado/.test(haystack));
    const isOndo = !isProtected && !isGold && !isMaple && (
      productKey === 'ondo-dr' || productKey === 'ondo' || productKey === 'usdy' || productKey === 'kamino'
      || /ondo|usdy|dolar rendendo|dólar rendendo|treasur/.test(haystack)
    );

    const target = isProtected ? 'protected' : isGold ? 'gold' : isMaple ? 'maple' : isOndo ? 'kamino' : null;
    if (!target) {
      return { success: false, error: execMsg('Não identifiquei o produto de Renda Real. Diga "Dólar Rendendo", "Crédito Privado Americano", "Ouro Digital" ou "Investimento Protegido".', 'I could not identify the Real Yield product. Say "Yielding Dollar", "US Private Credit", "Digital Gold" or "Protected Investment".') };
    }

    // Max-intent sweep em USDC: se o usuário pediu praticamente todo o saldo,
    // usar exatamente o saldo on-chain para nunca deixar dust.
    const usdcToken = tokens.find(t => (t.symbol || '').toUpperCase() === 'USDC');
    const usdcBal = usdcToken?.amount ?? 0;
    if (usdcBal > 0 && amount >= usdcBal * 0.995) {
      console.log(`[AlfredExecutor] RWA max-intent sweep USDC: ${amount} → ${usdcBal}`);
      amount = usdcBal;
    } else if (amount > usdcBal && usdcBal > 0) {
      amount = usdcBal;
    }

    const product = target === 'protected' ? protectedProduct
      : target === 'gold' ? goldProduct
      : target === 'maple' ? mapleProduct
      : kaminoProduct;
    const res = await product.deposit(amount, (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} });
    if (!res.success) return { success: false, error: res.error || execMsg('Falha no investimento de Renda Real', 'Real Yield investment failed') };

    return {
      success: true,
      txSignature: res.txSignature,
      actualOutput: amount,
      outputSymbol: target === 'kamino' ? 'Dólar Rendendo (Ondo USDY)'
        : target === 'maple' ? 'syrupUSDC (Maple)'
        : target === 'gold' ? 'Ouro Digital (PAXG)'
        : 'Protegido 70/30',
    };
  }, [ensureReady, kaminoProduct, mapleProduct, protectedProduct, goldProduct, jupiterProduct, tokens]);

  // RENDA REAL — resgate
  // Executa o resgate on-chain diretamente via os hooks dos produtos.
  const executeRendaRealResgate = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const productKey = String(d.product || d.productKey || '').toLowerCase();
    const haystack = `${JSON.stringify(d).toLowerCase()} ${(data.summary || '').toLowerCase()}`;

    if (productKey === JUPITER_EARN.key) {
      if (d.fullWithdraw !== true && !d.amount) return { success: false, error: execMsg('Informe a quantia em USDC ou confirme explicitamente retirar tudo do Jupiter Lend.', 'Enter the USDC amount or explicitly confirm withdrawing everything from Jupiter Lend.') };
      return jupiterProduct.execute(d.fullWithdraw === true ? 'redeem' : 'withdraw', String(d.amount ?? ''), cb?.onSignatureSent);
    }

    const isProtected = productKey === 'protected' || /protegid|protected/.test(haystack);
    const isGold = !isProtected && (
      productKey === 'gold' || productKey === 'paxg' || productKey === 'ouro'
      || /\b(ouro|paxg|gold|ouro digital|paxos gold)\b/.test(haystack)
    );
    const isMaple = !isProtected && !isGold && (productKey === 'maple' || /maple|syrup|renda fixa americana|cr[ée]dito privado/.test(haystack));
    const isOndo = !isProtected && !isGold && !isMaple && (
      productKey === 'ondo-dr' || productKey === 'ondo' || productKey === 'usdy' || productKey === 'kamino'
      || /ondo|usdy|dolar rendendo|dólar rendendo|treasur/.test(haystack)
    );
    const target = isProtected ? 'protected' : isGold ? 'gold' : isMaple ? 'maple' : isOndo ? 'kamino' : null;

    if (!target) {
      return { success: false, error: execMsg('Diga qual produto de Renda Real resgatar: "Dólar Rendendo", "Crédito Privado Americano", "Ouro Digital" ou "Investimento Protegido".', 'Say which Real Yield product to withdraw: "Yielding Dollar", "US Private Credit", "Digital Gold" or "Protected Investment".') };
    }

    const product = target === 'protected' ? protectedProduct
      : target === 'gold' ? goldProduct
      : target === 'maple' ? mapleProduct
      : kaminoProduct;
    const res = await product.withdraw((sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} });
    if (!res.success) return { success: false, error: res.error || execMsg('Falha no resgate de Renda Real', 'Real Yield withdrawal failed') };

    return { success: true, txSignature: res.txSignature, outputSymbol: target };
  }, [ensureReady, kaminoProduct, mapleProduct, protectedProduct, goldProduct, jupiterProduct]);

  // EMPRESTAR (lending deposit) — multi-token
  const executeEmprestar = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: execMsg('Valor inválido para empréstimo', 'Invalid lending amount') };

    const d: any = data.details || {};
    const tokenAliases: Record<string, string> = { TETHER: 'USDT', SOLANA: 'SOL' };
    const rawToken = String(d.token || d.asset || d.moeda || 'USDC').trim().toUpperCase();
    const token = tokenAliases[rawToken] || rawToken;
    const intent = lendingIntent(String(d.product || d.productKey || ''), token);
    if (intent === 'jupiter') return jupiterProduct.execute('deposit', String(d.amount ?? ''), cb?.onSignatureSent);
    if (intent === 'blocked') return { success: false, error: execMsg('Kamino Lending USDC ainda não está habilitado: falta validar a separação das posições antigas.', 'Kamino Lending USDC is not enabled yet: legacy position separation still needs validation.') };
    if (intent === 'clarify') return { success: false, error: execMsg('Qual produto de USDC você deseja? Jupiter Lend, Kamino USDC JLP ou Kamino USDC legado?', 'Which USDC product do you want? Jupiter Lend, Kamino USDC JLP or legacy Kamino USDC?') };
    if (!['USDC', 'USDT', 'SOL'].includes(token)) {
      return { success: false, error: execMsg('Token {0} ainda não suportado para emprestar. Use USDC, USDT ou SOL.', 'Token {0} is not supported for lending yet. Use USDC, USDT or SOL.', [token]) };
    }

    // SOL: caução da conta Kamino + taxas
    if (token === 'SOL' && solBalance < amount + 0.028) {
      return { success: false, error: execMsg('Saldo insuficiente para depósito e taxas. É necessário manter ao menos 0,03 SOL livre para caução e taxas na rede Solana.', 'Insufficient balance for deposit and fees. Keep at least 0.03 SOL free for rent and Solana network fees.') };
    }

    const userPubkey = new PublicKey(address);
    const tx = await buildKaminoDepositTx(userPubkey, amount, token);
    const signedTx = await signVersionedTx(tx, address);
    const result = await sendKaminoTransaction(signedTx, (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} });

    if (!result.success) return { success: false, error: result.error || execMsg('Depósito Kamino (Lending) falhou', 'Kamino (Lending) deposit failed') };

    const previousAmount = kaminoLendingPositions.find((position) => position.token === token)?.amount || 0;
    try { recordPendingLending(address, token, amount, previousAmount); addLendingBasis(address, token, amount); } catch (_) {}
    try {
      await supabase.from('rwa_investments').insert({
        wallet_address: address, asset: `KAMINO-LENDING-${token}`,
        amount_usdc: amount, amount_usdy: 0, tx_hash: result.txSignature || null,
      });
    } catch (e) { console.warn('[AlfredExecutor] Lending DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-lending' } }));
    return { success: true, txSignature: result.txSignature, actualOutput: amount, outputSymbol: `${token} (Kamino Lending)` };
  }, [address, signVersionedTx, solBalance, kaminoLendingPositions, jupiterProduct]);

  // EMPRESTAR — RESGATE (lending withdraw)
  const executeEmprestarResgate = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const tokenAliases: Record<string, string> = { TETHER: 'USDT', SOLANA: 'SOL' };
    const rawToken = String(d.token || d.asset || d.moeda || 'USDC').trim().toUpperCase();
    const token = tokenAliases[rawToken] || rawToken;
    if (String(d.product || d.productKey || '') === JUPITER_EARN.key) {
      if (d.fullWithdraw !== true && !d.amount) return { success: false, error: execMsg('Informe a quantia em USDC ou confirme explicitamente resgatar tudo do Jupiter Lend.', 'Enter the USDC amount or explicitly confirm withdrawing everything from Jupiter Lend.') };
      return jupiterProduct.execute(d.fullWithdraw === true ? 'redeem' : 'withdraw', String(d.amount ?? ''), cb?.onSignatureSent);
    }
    if (token === 'USDC' && String(d.product || d.productKey || '') !== 'kamino-usdc-legacy') return { success: false, error: execMsg('Identifique a posição USDC: Jupiter Lend, Kamino USDC JLP ou Kamino USDC legado. Não misturamos seus resgates.', 'Identify the USDC position: Jupiter Lend, Kamino USDC JLP or legacy Kamino USDC. We do not mix withdrawals.') };
    if (!['USDC', 'USDT', 'SOL'].includes(token)) {
      return { success: false, error: execMsg('Token {0} ainda não suportado. Use USDC, USDT ou SOL.', 'Token {0} is not supported yet. Use USDC, USDT or SOL.', [token]) };
    }

    const amount = extractAmount(data);
    const haystack = `${JSON.stringify(d)} ${data.summary || ''} ${(data as any).userMessage || ''}`;
    // "da minha posição" sozinho NÃO é resgate total — exige flag ou tudo/total/100%.
    const explicitFull = d.fullWithdraw === true || d.all === true || d.max === true ||
      /\b(tudo|todo|toda|todas|todos|total|100\s*%|completo|completa|integral|inteir[ao]|max(?:imo|imum)?|resgat[ae]\s+(?:toda|tudo|completo|integral|a\s+posi[cç][aã]o\s+inteira))\b/i.test(haystack);
    if (!explicitFull && (!amount || amount <= 0)) {
      return { success: false, error: execMsg('Informe o valor a resgatar ou confirme explicitamente resgatar tudo.', 'Enter the amount to withdraw or explicitly confirm withdrawing everything.') };
    }
    const amt: number | 'all' = explicitFull ? 'all' : amount;

    // Resgate compartilhado: quando é "tudo/máximo", varre o resto até zerar.
    const { executeKaminoWithdraw } = await import('@/services/solana/kaminoWithdrawAll');
    const result = await executeKaminoWithdraw({
      wallet: address,
      token,
      amount: amt,
      recordedAmount: kaminoLendingPositions.find((p) => p.token === token)?.amount || 0,
      sign: (tx) => signVersionedTx(tx, address),
      onSignature: (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} },
    });
    if (!result.success) return { success: false, error: result.error || execMsg('Resgate Kamino falhou', 'Kamino withdrawal failed') };

    try { reduceLendingBasis(address, token, amt === 'all' ? 'all' : Number(amt)); } catch (_) {}
    if (result.alreadyClosed || amt === 'all') {
      try {
        const { markLendingPositionClosed } = await import('@/hooks/lending/useKaminoLendingPositions');
        markLendingPositionClosed(address, token);
      } catch (_) {}
    }


    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-lending-resgate' } }));
    return { success: true, txSignature: result.txSignature, outputSymbol: `${token} (Kamino)` };
  }, [address, signVersionedTx, jupiterProduct]);

  // PEGAR EMPRESTADO (Borrow) — abre wizard com risco obrigatório
  // Por segurança, Whaile NÃO executa borrow direto. Abre o wizard pré-preenchido
  // em Ganhar Pegar Emprestado, onde o usuário precisa marcar o checkbox de risco.
  const executePegarEmprestado = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const tokenAliases: Record<string, string> = { TETHER: 'USDT', SOLANA: 'SOL' };
    const norm = (v: any) => {
      const s = String(v || '').trim().toUpperCase();
      return tokenAliases[s] || s;
    };
    const collateralToken = norm(d.collateralToken || d.garantia || 'SOL');
    const borrowToken = norm(d.borrowToken || d.token || 'USDC');
    const collateralAmount = parseNumeric(d.collateralAmount || d.colateral);
    const borrowAmount = parseNumeric(d.borrowAmount || d.valor || data.amount);

    window.dispatchEvent(new CustomEvent('alfred-open-borrow', {
      detail: { collateralToken, borrowToken, collateralAmount, borrowAmount, autoOpen: true },
    }));
    // Best-effort navigation hint — many parts of the app already navigate via global events.
    try { navigate('/earn?tab=borrow'); } catch (_) { /* ignore */ }

    // Abre o wizard; nenhuma assinatura foi pedida ainda — não marcar sucesso/recibo.
    return {
      success: false,
      error: execMsg('Revise o risco em Pegar Emprestado e assine no wizard. Nenhuma transação foi enviada.', 'Review the risk in Borrow and sign in the wizard. No transaction was sent.'),
    };
  }, [navigate]);

  // PAGAR EMPRÉSTIMO (Borrow repay)
  const executePagarEmprestimo = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const tokenAliases: Record<string, string> = { TETHER: 'USDT', SOLANA: 'SOL' };
    const rawToken = String(d.token || d.borrowToken || d.moeda || 'USDC').trim().toUpperCase();
    const token = tokenAliases[rawToken] || rawToken;
    if (!['USDC', 'USDT', 'SOL'].includes(token)) {
      return { success: false, error: execMsg('Token {0} não suportado para pagamento. Use USDC, USDT ou SOL.', 'Token {0} is not supported for repayment. Use USDC, USDT or SOL.', [token]) };
    }

    const amount = extractAmount(data);
    const haystack = `${JSON.stringify(d)} ${data.summary || ''} ${(data as any).userMessage || ''}`;
    const fullRepay = d.fullRepay === true || d.all === true || d.max === true ||
      (!amount || amount <= 0) ||
      /\b(tudo|todo|toda|todas|todos|total|100\s*%|quitar|quita[rç][aã]o|integral|inteir[ao]|completo|completa|max(?:imo|imum)?|posi[cç][aã]o|resgat[ae]\s+(?:toda|tudo|completo|integral|posi[cç][aã]o)|pagar\s+(?:tudo|todo|toda|integral|completo))\b/i.test(haystack);
    const amt: number | 'all' = fullRepay ? 'all' : amount;

    const tx = await buildKaminoRepay(new PublicKey(address), amt, token);
    const signedTx = await signVersionedTx(tx, address);
    const result = await sendKaminoTransaction(signedTx, (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} });
    if (!result.success) return { success: false, error: result.error || execMsg('Pagamento falhou', 'Repayment failed') };

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-borrow-repay' } }));
    return { success: true, txSignature: result.txSignature, outputSymbol: `${token} pago` };
  }, [address, signVersionedTx]);

  // ADICIONAR GARANTIA (collateral deposit, same as lending deposit)
  const executeAdicionarGarantia = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: execMsg('Valor inválido para garantia', 'Invalid collateral amount') };

    const d: any = data.details || {};
    const tokenAliases: Record<string, string> = { TETHER: 'USDT', SOLANA: 'SOL' };
    const rawToken = String(d.token || d.collateralToken || 'SOL').trim().toUpperCase();
    const token = tokenAliases[rawToken] || rawToken;
    if (!['SOL', 'USDC'].includes(token)) {
      return { success: false, error: execMsg('Garantia {0} não suportada. Use SOL ou USDC.', 'Collateral {0} is not supported. Use SOL or USDC.', [token]) };
    }
    if (token === 'SOL' && solBalance - amount < SOL_FEE_BUFFER) {
      return { success: false, error: execMsg('Saldo de SOL insuficiente: reserve {0} SOL para taxas.', 'Insufficient SOL: reserve {0} SOL for fees.', [SOL_FEE_BUFFER]) };
    }

    const tx = await buildKaminoDepositTx(new PublicKey(address), amount, token);
    const signedTx = await signVersionedTx(tx, address);
    const result = await sendKaminoTransaction(signedTx, (sig) => { try { cb?.onSignatureSent?.(sig); } catch (_) {} });
    if (!result.success) return { success: false, error: result.error || execMsg('Falha ao adicionar garantia', 'Failed to add collateral') };

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-borrow-collateral' } }));
    return { success: true, txSignature: result.txSignature, actualOutput: amount, outputSymbol: `${token} (garantia)` };
  }, [address, signVersionedTx, solBalance]);



  // TRANSFER (envio para endereço externo)
  // O modal do Whaile é a etapa de revisão. Ao confirmar, a transação é montada
  // imediatamente e enviada ao signer oficial do Privy — sem abrir My Wallet.
  const executeTransfer = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    { const _r = ensureReady(); if (_r.ok === false) return { success: false, error: _r.error }; }

    const d: any = data.details || {};
    const toAddress: string = String(d.toAddress || d.to || d.destino || '').trim();
    const tokenSymbolRaw: string = String(d.token || d.asset || d.moeda || 'SOL').trim().toUpperCase();
    const tokenAliases: Record<string, string> = {
      'TETHER': 'USDT', 'BITCOIN': 'BTC', 'ETHEREUM': 'ETH', 'SOLANA': 'SOL',
    };
    const tokenSymbol = tokenAliases[tokenSymbolRaw] || tokenSymbolRaw;
    const amount = extractAmount(data);

    if (!toAddress) {
      return { success: false, error: execMsg('Informe o endereço de destino para continuar.', 'Enter the destination address to continue.') };
    }
    if (!isValidSolanaAddress(toAddress)) {
      return { success: false, error: execMsg('Endereço de destino inválido. Verifique se é um endereço Solana válido.', 'Invalid destination address. Check that it is a valid Solana address.') };
    }
    if (toAddress === address) {
      return { success: false, error: execMsg('Você não pode enviar para o seu próprio endereço.', 'You cannot send to your own address.') };
    }
    if (!amount || amount <= 0) {
      return { success: false, error: execMsg('Informe um valor válido para o envio.', 'Enter a valid amount to send.') };
    }

    // Resolve mint (para SPL) e valida saldo
    let mint: string | null = null;
    if (tokenSymbol === 'SOL') {
      const maxSendable = Math.max(0, solBalance - SOL_FEE_BUFFER);
      if (amount > maxSendable) {
        return { success: false, error: execMsg('Saldo insuficiente. Máximo disponível: {0} SOL (reserva 0.01 SOL para taxa).', 'Insufficient balance. Max available: {0} SOL (0.01 SOL reserved for fees).', [maxSendable.toFixed(6)]) };
      }
    } else {
      const matchingToken = tokens.find(t => (t.symbol || '').toUpperCase() === tokenSymbol);
      mint = (d.mint as string | undefined) || matchingToken?.mint || null;
      if (!mint) {
        return { success: false, error: execMsg('Não encontrei o token {0} na sua carteira.', 'I could not find token {0} in your wallet.', [tokenSymbol]) };
      }
      if (matchingToken && amount > matchingToken.amount) {
        return { success: false, error: execMsg('Saldo de {0} insuficiente. Disponível: {1}.', 'Insufficient {0} balance. Available: {1}.', [tokenSymbol, matchingToken.amount]) };
      }
    }

    const signer = (tx: Transaction) => signLegacyTx(tx, address);
    const result = tokenSymbol === 'SOL'
      ? await sendSolTransfer(address, toAddress, amount, signer)
      : await sendSplTransfer(address, toAddress, mint as string, amount, signer);

    if (result.signature) cb?.onSignatureSent?.(result.signature);

    if (!result.success) {
      return {
        success: false,
        pending: Boolean(result.pending && result.signature),
        txSignature: result.signature,
        error: result.error || execMsg('Não foi possível concluir o envio.', 'Could not complete the transfer.'),
      };
    }

    void refreshBalance();
    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { timestamp: Date.now(), source: 'alfred-transfer', token: tokenSymbol, amount },
    }));

    return {
      success: true,
      txSignature: result.signature,
      actualOutput: amount,
      outputSymbol: tokenSymbol,
    };
  }, [address, solBalance, tokens, signLegacyTx, refreshBalance]);

  // MAIN EXECUTOR
  const execute = useCallback(async (data: ConfirmationData, cb?: ExecutionCallbacks): Promise<ExecutionResult> => {
    // Always allow new execution — reset state for sequential operations
    setIsExecuting(true);

    // Wrap the caller's onSignatureSent so isExecuting is released as soon as
    // the tx signature is broadcast. Confirmation polling continues in the
    // background but the next operation can already start with a clean state.
    const wrappedCb: ExecutionCallbacks = {
      onSignatureSent: (sig: string) => {
        setIsExecuting(false);
        try { cb?.onSignatureSent?.(sig); } catch (e) { console.warn('[AlfredExecutor] wrapped onSignatureSent cb error:', e); }
      },
    };

    try {
      const explicitProduct = String(data.details?.product || data.details?.productKey || '');
      if (explicitProduct === KAMINO_JLP.key) {
        const deposit = ['emprestar', 'lending', 'lending_deposit'].includes(data.operation);
        const withdraw = ['emprestar_resgate', 'lending_resgate', 'lending_withdraw', 'resgate_emprestar'].includes(data.operation);
        if ((!deposit && !withdraw) || String(data.details?.token || '').toUpperCase() !== 'USDC') return { success: false, error: execMsg('Kamino JLP aceita apenas emprestar ou resgatar USDC na revisão própria de Empréstimos.', 'Kamino JLP only accepts lending or withdrawing USDC in the dedicated Lending review.') };
        const fullWithdraw = String(data.details?.fullWithdraw) === 'true';
        const params = new URLSearchParams({ product: KAMINO_JLP.key, action: withdraw ? 'withdraw' : 'deposit', amount: String(data.details?.amount ?? ''), all: String(fullWithdraw) });
        navigate(`/lending?${params}`);
        window.dispatchEvent(new CustomEvent('alfred-open-lending', { detail: { product: KAMINO_JLP.key, action: withdraw ? 'withdraw' : 'deposit', amountUsdc: data.details?.amount, fullWithdraw } }));
        return { success: false, error: execMsg('Revise Kamino USDC, mercado JLP, em Empréstimos e confirme os riscos antes de assinar. Nenhuma transação foi enviada.', 'Review Kamino USDC, JLP market, in Lending and confirm the risks before signing. No transaction was sent.') };
      }
      if (explicitProduct === 'kamino-lending-usdc') return { success: false, error: execMsg('Novo Kamino Lending USDC ainda não habilitado; as posições antigas permanecem no fluxo original.', 'New Kamino Lending USDC is not enabled yet; legacy positions stay on the original flow.') };
      if (explicitProduct === JUPITER_EARN.key) {
        const action = jupiterLendingAction(data.operation);
        if (!action || String(data.details?.token || 'USDC').toUpperCase() !== 'USDC') return { success: false, error: execMsg('Jupiter Lend aceita apenas emprestar ou resgatar USDC em Empréstimos.', 'Jupiter Lend only accepts lending or withdrawing USDC in Lending.') };
        // Already-reviewed confirmation flows keep their direct execution and receipt owner.
        if (action === 'deposit') return await executeRendaReal(data, wrappedCb);
        return await executeRendaRealResgate(data, wrappedCb);
      }
      switch (data.operation) {
        case 'theme_basket': return await executeThemeBasket(data, wrappedCb);
        case 'swap': return await executeSwap(data, wrappedCb);
        case 'staking': return await executeStaking(data, wrappedCb);
        case 'unstaking':
        case 'unstake':
        case 'staking_resgate':
        case 'resgate':
        case 'resgate_staking':
          return await executeUnstaking(data, wrappedCb);
        case 'farming': return await executeFarming(data);
        case 'liquidez': return await executeLiquidez(data, wrappedCb);
        case 'liquidez_resgate':
        case 'resgate_liquidez':
          return await executeLiquidezResgate(data, wrappedCb);
        case 'renda_real': return await executeRendaReal(data, wrappedCb);
        case 'renda_real_resgate':
        case 'rwa_resgate':
        case 'resgate_renda_real':
          return await executeRendaRealResgate(data, wrappedCb);
        case 'emprestar':
        case 'lending':
        case 'lending_deposit':
          return await executeEmprestar(data, wrappedCb);
        case 'emprestar_resgate':
        case 'lending_resgate':
        case 'lending_withdraw':
        case 'resgate_emprestar':
          return await executeEmprestarResgate(data, wrappedCb);
        case 'pegar_emprestado':
        case 'borrow':
        case 'borrow_open':
          return await executePegarEmprestado(data);
        case 'pagar_emprestimo':
        case 'borrow_repay':
        case 'repay':
        case 'quitar_emprestimo':
          return await executePagarEmprestimo(data, wrappedCb);
        case 'adicionar_garantia':
        case 'add_collateral':
        case 'reforcar_garantia':
          return await executeAdicionarGarantia(data, wrappedCb);
        case 'transfer':
        case 'transferencia':
        case 'envio':
        case 'enviar':
          return await executeTransfer(data, wrappedCb);
        default:
          return { success: false, error: execMsg('Operação desconhecida: {0}', 'Unknown operation: {0}', [data.operation]) };
      }
    } catch (err: any) {
      console.error('[AlfredExecutor] Unexpected error:', err);
      if (err.message?.includes('cancelada') || err.message?.includes('rejected')) {
        return { success: false, error: execMsg('Transação cancelada pelo usuário', 'Transaction cancelled by the user') };
      }
      return { success: false, error: err.message || execMsg('Erro inesperado', 'Unexpected error') };
    } finally {
      setIsExecuting(false);
    }
  }, [navigate, executeThemeBasket, executeSwap, executeStaking, executeUnstaking, executeFarming, executeLiquidez, executeLiquidezResgate, executeRendaReal, executeRendaRealResgate, executeEmprestar, executeEmprestarResgate, executePegarEmprestado, executePagarEmprestimo, executeAdicionarGarantia, executeTransfer]);


  return { execute, isExecuting };
}

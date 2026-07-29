/**
 * Meteora DLMM Zap-In Service
 *
 * Allows users to deposit liquidity by providing a single BRL amount paid with
 * SOL / USDC / USDT. Internally:
 *   1. Splits BRL value 50/50 between the pool's token A and token B (in USD).
 *   2. Uses Jupiter to swap from the source token into A and into B (skipping
 *      a swap when the source already matches one side of the pair).
 *   3. Calls the existing addLiquidityToPool flow with the resulting amounts.
 *
 * Designed to coexist with `meteoraLiquidity.ts` — withdrawals + legacy
 * positions remain untouched.
 */
import { Connection, PublicKey, LAMPORTS_PER_SOL, VersionedTransaction } from '@solana/web3.js';
import { jupiterService, QuoteResult } from '@/services/solana/jupiterService';
import {
  addLiquidityToPool,
  LiquidityPoolKey,
  LIQUIDITY_SOL_BUFFER,
  getLiquidityPoolByKey,
  getSplTokenBalance,
} from '@/services/solana/meteoraLiquidity';

export type ZapSourceToken = 'SOL' | 'USDC' | 'USDT';

export interface ZapPoolDescriptor {
  tokenA: { symbol: string; displayName: string; mint: string; decimals: number };
  tokenB: { symbol: string; displayName: string; mint: string; decimals: number };
}

export interface ZapInPreview {
  errors: string[];
  source: ZapSourceToken;
  sourceAmount: number;             // amount of source token spent (gross, before swaps)
  amountAEstimated: number;         // estimated amount of token A entering the pool
  amountBEstimated: number;         // estimated amount of token B entering the pool
  swapAQuote: QuoteResult | null;   // null when source already equals tokenA
  swapBQuote: QuoteResult | null;   // null when source already equals tokenB
  totalPriceImpactPct: number;      // worst-case price impact across the two swaps
  warnings: string[];
}

export interface ZapInExecutionResult {
  success: boolean;
  txHashes: string[];
  amountADeposited: number;
  amountBDeposited: number;
  error?: string;
}

import { getSolanaConnection } from './rpc';

function getConnection(): Connection {
  return getSolanaConnection();
}

/**
 * Approximate USD value of 1 unit of the source token.
 * SOL is fetched live via Jupiter (1 SOL → USDC). Stables assumed at $1.
 */
async function getSourceUsdPrice(source: ZapSourceToken): Promise<number> {
  if (source === 'USDC' || source === 'USDT') return 1;
  // SOL: derive via Jupiter quote 1 SOL -> USDC
  try {
    const q = await jupiterService.getQuote('SOL', 'USDC', 1, 50);
    if (q && q.outputAmount > 0) return q.outputAmount;
  } catch (err) {
    console.warn('[MeteoraZapIn] Failed to derive SOL price from Jupiter:', err);
  }
  return 0; // caller will treat as "unknown"
}

/**
 * Pick the best source token for a given pool/balance combination.
 * Priority: SOL > USDC > USDT (configurable in UI later).
 * Returns null if user has no balance in any of them.
 */
export function pickDefaultSourceToken(
  solBalance: number,
  usdcBalance: number,
  usdtBalance: number,
  brlAmount: number,
  usdBrlRate: number,
  solUsdPrice: number,
  poolHasSol: boolean = true,
): ZapSourceToken | null {
  const usdNeeded = brlAmount / Math.max(usdBrlRate, 0.01);
  // Reserve the same SOL amount enforced by the dialog/runtime.
  const solUsable = Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE);
  const solUsdAvailable = solUsdPrice > 0 ? solUsable * solUsdPrice : 0;

  // For stable-stable pools, prefer stables to avoid touching SOL beyond fees.
  if (!poolHasSol) {
    if (usdcBalance >= usdNeeded) return 'USDC';
    if (usdtBalance >= usdNeeded) return 'USDT';
    if (solUsdAvailable >= usdNeeded && solUsdPrice > 0) return 'SOL';
  }

  if (solUsdAvailable >= usdNeeded && solUsdPrice > 0) return 'SOL';
  if (usdcBalance >= usdNeeded) return 'USDC';
  if (usdtBalance >= usdNeeded) return 'USDT';
  // Fallback: pick the largest USD-equivalent balance even if not enough
  const candidates: { token: ZapSourceToken; usd: number }[] = [
    { token: 'SOL' as ZapSourceToken, usd: solUsdAvailable },
    { token: 'USDC' as ZapSourceToken, usd: usdcBalance },
    { token: 'USDT' as ZapSourceToken, usd: usdtBalance },
  ];
  candidates.sort((a, b) => b.usd - a.usd);
  return candidates[0].usd > 0 ? candidates[0].token : null;
}

/**
 * Build a Zap-in preview: ask Jupiter for the two swaps needed to reach the
 * pool's pair starting from `source` with `sourceAmount` units.
 */
export async function getZapInPreview(
  pool: ZapPoolDescriptor,
  source: ZapSourceToken,
  sourceAmount: number
): Promise<ZapInPreview> {
  const warnings: string[] = [];
  const errors: string[] = [];
  if (sourceAmount <= 0) {
    return {
      source,
      sourceAmount,
      amountAEstimated: 0,
      amountBEstimated: 0,
      swapAQuote: null,
      swapBQuote: null,
      totalPriceImpactPct: 0,
      errors,
      warnings,
    };
  }

  // Half goes to side A, half to side B (in source units)
  const halfA = sourceAmount / 2;
  const halfB = sourceAmount - halfA;

  const symA = pool.tokenA.symbol === 'WBTC' ? 'WBTC' : pool.tokenA.symbol === 'WETH' ? 'WETH' : pool.tokenA.symbol;
  const symB = pool.tokenB.symbol === 'WBTC' ? 'WBTC' : pool.tokenB.symbol === 'WETH' ? 'WETH' : pool.tokenB.symbol;

  let swapAQuote: QuoteResult | null = null;
  let amountAEstimated = halfA;

  if (source !== symA) {
    try {
      swapAQuote = await jupiterService.getQuote(source, symA, halfA, 100);
      if (!swapAQuote) {
        errors.push(`Não foi possível obter cotação ${source} → ${pool.tokenA.displayName}.`);
      } else {
        amountAEstimated = swapAQuote.outputAmount;
        if (swapAQuote.priceImpact > 2) {
          warnings.push(`Impacto de preço alto na conversão para ${pool.tokenA.displayName}: ${swapAQuote.priceImpact.toFixed(2)}%`);
        }
      }
    } catch (err: any) {
      errors.push(`Falha ao cotar ${source} → ${pool.tokenA.displayName}: ${err?.message || 'erro'}`);
    }
  }

  let swapBQuote: QuoteResult | null = null;
  let amountBEstimated = halfB;

  if (source !== symB) {
    try {
      swapBQuote = await jupiterService.getQuote(source, symB, halfB, 100);
      if (!swapBQuote) {
        errors.push(`Não foi possível obter cotação ${source} → ${pool.tokenB.displayName}.`);
      } else {
        amountBEstimated = swapBQuote.outputAmount;
        if (swapBQuote.priceImpact > 2) {
          warnings.push(`Impacto de preço alto na conversão para ${pool.tokenB.displayName}: ${swapBQuote.priceImpact.toFixed(2)}%`);
        }
      }
    } catch (err: any) {
      errors.push(`Falha ao cotar ${source} → ${pool.tokenB.displayName}: ${err?.message || 'erro'}`);
    }
  }

  const totalPriceImpactPct = Math.max(
    swapAQuote?.priceImpact || 0,
    swapBQuote?.priceImpact || 0,
  );

  return {
    source,
    sourceAmount,
    amountAEstimated,
    amountBEstimated,
    swapAQuote,
    swapBQuote,
    totalPriceImpactPct,
    errors,
    warnings,
  };
}

/**
 * Total SOL reservation used at deposit time (rent buffer + priority-fee headroom
 * + last-mile cushion). Mirrors the constants used inside `executeZapIn` so the
 * upstream validators and UI advertise the SAME cap the runtime enforces.
 */
export const LIQUIDITY_SOL_TOTAL_RESERVE = 0.10;

/**
 * Valor mínimo (em R$) para abrir uma posição de liquidez.
 * Abaixo disso, os custos fixos da rede (aluguel da posição + taxas)
 * — ~0.07 SOL — comem uma fatia grande do depósito. Ver mem://features/solana/liquidity-implementation-spec.
 *
 * - HARD: bloqueio duro (botão desabilitado, Alfred não abre modal).
 * - RECOMMENDED: aviso amarelo, mas usuário pode prosseguir.
 * - FIXED_COST_SOL_ESTIMATE: usado para calcular o custo em BRL em tempo real.
 */
export const LIQUIDITY_MIN_HARD_BRL = 80;
export const LIQUIDITY_MIN_RECOMMENDED_BRL = 150;
export const LIQUIDITY_FIXED_COST_SOL_ESTIMATE = 0.07;

/**
 * Validate user has enough balance for the zap-in.
 *
 * When the pool contains SOL and the user pays with SOL, the wallet must retain
 * TOTAL_RESERVE **on top of** the amount that will leave (half swapped, half
 * deposited as the SOL leg). Same net rule as stable-source pools, but we keep
 * the flag to phrase the error and compute the max clearly.
 */
export function validateZapInBalance(
  source: ZapSourceToken,
  sourceAmount: number,
  solBalance: number,
  usdcBalance: number,
  usdtBalance: number,
  poolContainsSol: boolean = true,
): { ok: boolean; error?: string; maxDepositable?: number } {
  if (sourceAmount <= 0) return { ok: false, error: 'Valor inválido.' };

  const RESERVE = LIQUIDITY_SOL_TOTAL_RESERVE;

  if (source === 'SOL') {
    if (solBalance < RESERVE) {
      return {
        ok: false,
        maxDepositable: 0,
        error: `Você precisa de pelo menos ${RESERVE.toFixed(2)} SOL livre na carteira só para taxa de rede e aluguel da posição. Saldo atual: ${solBalance.toFixed(4)} SOL.`,
      };
    }
    const needed = sourceAmount + RESERVE;
    if (solBalance < needed) {
      const maxDepositable = Math.max(0, solBalance - RESERVE);
      const extraHint = poolContainsSol
        ? ' Como este par contém SOL, metade fica como perna SOL do depósito e metade é convertida no outro token — os dois lados saem do seu saldo.'
        : '';
      return {
        ok: false,
        maxDepositable,
        error: `Você tem ${solBalance.toFixed(4)} SOL. Para depositar ${sourceAmount.toFixed(4)} SOL precisaria de ${needed.toFixed(4)} SOL (depósito + ${RESERVE.toFixed(2)} reservados para rede/rent).${extraHint} Reduza para no máximo ${maxDepositable.toFixed(4)} SOL.`,
      };
    }
    return { ok: true, maxDepositable: Math.max(0, solBalance - RESERVE) };
  }

  if (solBalance < RESERVE) {
    return {
      ok: false,
      error: `Você precisa de pelo menos ${RESERVE.toFixed(2)} SOL na carteira para pagar a taxa de rede e o aluguel da posição. Saldo atual: ${solBalance.toFixed(4)} SOL.`,
    };
  }
  const balance = source === 'USDC' ? usdcBalance : usdtBalance;
  if (balance < sourceAmount) {
    return {
      ok: false,
      maxDepositable: balance,
      error: `Saldo insuficiente de ${source}. Você tem ${balance.toFixed(2)} e precisa de ${sourceAmount.toFixed(2)}.`,
    };
  }
  return { ok: true, maxDepositable: balance };
}


/**
 * Execute the Zap-in: signs and sends up to 2 swaps then the addLiquidity call.
 * Both signers are needed because Jupiter uses VersionedTransaction while
 * Meteora SDK still emits legacy Transaction objects.
 */
export async function executeZapIn(opts: {
  walletAddress: string;
  poolKey: LiquidityPoolKey;
  source: ZapSourceToken;
  sourceAmount: number;
  swapAQuote: QuoteResult | null;
  swapBQuote: QuoteResult | null;
  signVersionedTx: (tx: VersionedTransaction) => Promise<VersionedTransaction>;
  signLegacyTx: (tx: any) => Promise<any>;
  onSignatureSent?: (txSignature: string) => void;
  onProgress?: (step: 'swap-a' | 'swap-b' | 'add-liquidity', state: 'start' | 'done') => void;
}): Promise<ZapInExecutionResult> {
  const {
    walletAddress, poolKey, source, swapAQuote, swapBQuote,
    signVersionedTx, signLegacyTx, onSignatureSent, onProgress,
  } = opts;

  const conn = getConnection();
  const userPk = new PublicKey(walletAddress);
  const pool = getLiquidityPoolByKey(poolKey);
  const txHashes: string[] = [];

  // Helper: poll until balance increases by `expectedDelta` OR timeout.
  // Returns the final balance reading (may be lower than expected after timeout).
  const pollBalanceIncrease = async (
    mint: string,
    decimals: number,
    baselineBalance: number,
    expectedDelta: number,
    label: string,
  ): Promise<number> => {
    const target = baselineBalance + expectedDelta * 0.95; // accept 5% slippage shortfall
    const maxWaitMs = 20_000;
    const intervalMs = 1500;
    const start = Date.now();
    let last = baselineBalance;
    while (Date.now() - start < maxWaitMs) {
      const bal = await getSplTokenBalance(conn, userPk, mint, decimals);
      if (bal !== null) {
        last = bal;
        if (bal >= target) {
          console.log(`[MeteoraZapIn] ${label} settled: ${bal} (baseline ${baselineBalance}, target ${target.toFixed(6)})`);
          return bal;
        }
      }
      await new Promise(r => setTimeout(r, intervalMs));
    }
    console.warn(`[MeteoraZapIn] ${label} timed out waiting for settlement. Last balance: ${last}, expected at least ${target.toFixed(6)}`);
    return last;
  };

  // Snapshot baseline balances BEFORE any swap (so we measure the real delta)
  const baselineA = (await getSplTokenBalance(conn, userPk, pool.tokenA.mint, pool.tokenA.decimals)) ?? 0;
  const baselineB = (await getSplTokenBalance(conn, userPk, pool.tokenB.mint, pool.tokenB.decimals)) ?? 0;
  const baselineSolLamports = await conn.getBalance(userPk);
  const baselineSol = baselineSolLamports / LAMPORTS_PER_SOL;

  // ─── Swap A ───
  if (swapAQuote) {
    onProgress?.('swap-a', 'start');
    const res = await jupiterService.executeSwap(swapAQuote.rawQuote, walletAddress, signVersionedTx, onSignatureSent);
    if (!res.success) {
      return {
        success: false,
        txHashes,
        amountADeposited: 0,
        amountBDeposited: 0,
        error: `Falha na conversão para token A: ${res.error || 'erro desconhecido'}`,
      };
    }
    if (res.txSignature) txHashes.push(res.txSignature);
    onProgress?.('swap-a', 'done');
  }

  // ─── Swap B ───
  if (swapBQuote) {
    onProgress?.('swap-b', 'start');
    const res = await jupiterService.executeSwap(swapBQuote.rawQuote, walletAddress, signVersionedTx, onSignatureSent);
    if (!res.success) {
      return {
        success: false,
        txHashes,
        amountADeposited: 0,
        amountBDeposited: 0,
        error: `Falha na conversão para token B: ${res.error || 'erro desconhecido'}. A primeira conversão pode ter sido executada — verifique sua carteira.`,
      };
    }
    if (res.txSignature) txHashes.push(res.txSignature);
    onProgress?.('swap-b', 'done');
  }

  // ─── Wait for both swaps to settle on-chain (real balance increase) ───
  // Skip polling for SOL (native, no SPL ATA) — just wait briefly.
  const isASol = pool.tokenA.symbol === 'SOL';
  const isBSol = pool.tokenB.symbol === 'SOL';

  let realBalanceA = baselineA;
  let realBalanceB = baselineB;

  if (swapAQuote && !isASol) {
    realBalanceA = await pollBalanceIncrease(
      pool.tokenA.mint, pool.tokenA.decimals,
      baselineA, swapAQuote.outputAmount, `swap A (${pool.tokenA.symbol})`
    );
  } else if (!swapAQuote && !isASol) {
    // Source already was tokenA — re-read current balance
    realBalanceA = (await getSplTokenBalance(conn, userPk, pool.tokenA.mint, pool.tokenA.decimals)) ?? baselineA;
  }

  if (swapBQuote && !isBSol) {
    realBalanceB = await pollBalanceIncrease(
      pool.tokenB.mint, pool.tokenB.decimals,
      baselineB, swapBQuote.outputAmount, `swap B (${pool.tokenB.symbol})`
    );
  } else if (!swapBQuote && !isBSol) {
    realBalanceB = (await getSplTokenBalance(conn, userPk, pool.tokenB.mint, pool.tokenB.decimals)) ?? baselineB;
  }

  // ─── Read current SOL balance after swaps (for accurate SOL-leg sizing) ───
  // Wait briefly for swap settlement before reading SOL balance
  if (isASol || isBSol || opts.source === 'SOL') {
    await new Promise(r => setTimeout(r, 2500));
  }
  const currentSolLamports = await conn.getBalance(userPk);
  const currentSol = currentSolLamports / LAMPORTS_PER_SOL;

  // ─── Compute deposit amounts ───
  // For SPL tokens: cap by ACTUAL on-chain balance (with margin) so we never overshoot.
  // For SOL: derive from current on-chain balance minus reserved buffer (with extra safety).
  const SPL_SAFETY = 0.99;
  const SOL_SAFETY = 0.95;
  // Extra reserve for priority fee fluctuation + wrap rounding on top of LIQUIDITY_SOL_BUFFER
  const SOL_EXTRA_RESERVE = 0.025;
  // Final fixed cushion (5 milisol) to absorb any last-mile arithmetic drift
  const SOL_FINAL_CUSHION = 0.005;
  // Minimum SOL leg accepted by Meteora — anything below is rejected as dust
  const SOL_MIN_LEG = 0.01;

  const computeSolLeg = (plannedAmount: number): number => {
    // Subtract ALL absolute reserves first, then apply percentage safety on the remainder
    const usable = currentSol - LIQUIDITY_SOL_BUFFER - SOL_EXTRA_RESERVE - SOL_FINAL_CUSHION;
    if (usable <= 0) return 0;
    return Math.min(Math.max(0, plannedAmount), usable * SOL_SAFETY);
  };

  // Compute SPL leg = min(planned amount from quote, real on-chain available * margin).
  const computeSplLeg = (
    realBalance: number,
    baseline: number,
    plannedAmount: number,
  ): number => {
    const delta = Math.max(0, realBalance - baseline);
    // Available = whatever actually arrived from the swap, OR (if no swap) the full current balance.
    const available = delta > 0 ? delta : realBalance;
    const planned = Math.max(0, plannedAmount);
    // Final cap: the smaller between what we planned and what's actually there.
    return Math.min(planned, available) * SPL_SAFETY;
  };

  let finalA: number;
  if (isASol) {
    const planned = swapAQuote?.outputAmount ?? opts.sourceAmount / 2;
    finalA = computeSolLeg(planned);
  } else {
    const planned = swapAQuote?.outputAmount ?? opts.sourceAmount / 2;
    finalA = computeSplLeg(realBalanceA, baselineA, planned);
  }

  let finalB: number;
  if (isBSol) {
    const planned = swapBQuote?.outputAmount ?? opts.sourceAmount / 2;
    finalB = computeSolLeg(planned);
  } else {
    const planned = swapBQuote?.outputAmount ?? opts.sourceAmount / 2;
    finalB = computeSplLeg(realBalanceB, baselineB, planned);
  }

  const solUsableRaw = currentSol - LIQUIDITY_SOL_BUFFER - SOL_EXTRA_RESERVE - SOL_FINAL_CUSHION;
  console.log('[MeteoraZapIn] Pre-deposit diagnostics:', {
    poolKey,
    source: opts.source,
    pair: `${pool.tokenA.symbol}/${pool.tokenB.symbol}`,
    isASol, isBSol,
    baselineA, realBalanceA, deltaA: realBalanceA - baselineA,
    baselineB, realBalanceB, deltaB: realBalanceB - baselineB,
    baselineSol, currentSol,
    LIQUIDITY_SOL_BUFFER,
    SOL_EXTRA_RESERVE,
    SOL_FINAL_CUSHION,
    solUsableRaw,
    solUsableAfterSafety: Math.max(0, solUsableRaw) * SOL_SAFETY,
    finalA, finalB,
    plannedA: swapAQuote?.outputAmount ?? null,
    plannedB: swapBQuote?.outputAmount ?? null,
  });

  // Guard: SOL leg below dust minimum — Meteora rejects, fail fast with clear message
  const solLegTooSmall = (isASol && finalA < SOL_MIN_LEG) || (isBSol && finalB < SOL_MIN_LEG);
  if (solLegTooSmall) {
    const totalReserve = LIQUIDITY_SOL_BUFFER + SOL_EXTRA_RESERVE + SOL_FINAL_CUSHION;
    return {
      success: false,
      txHashes,
      amountADeposited: 0,
      amountBDeposited: 0,
      error: `Após as conversões, não sobrou SOL suficiente para criar a posição e adicionar liquidez (saldo atual: ${currentSol.toFixed(4)} SOL, reserva necessária para rent + taxas: ${totalReserve.toFixed(3)} SOL, mínimo por perna: ${SOL_MIN_LEG} SOL). Os tokens convertidos estão na sua carteira. Reduza o valor ou mantenha mais SOL livre.`,
    };
  }

  // Guard: if an SPL leg ended up at zero (swap delivered nothing detectable)
  if ((!isASol && finalA <= 0) || (!isBSol && finalB <= 0)) {
    const shortToken = (!isASol && finalA <= 0) ? pool.tokenA.displayName : pool.tokenB.displayName;
    return {
      success: false,
      txHashes,
      amountADeposited: 0,
      amountBDeposited: 0,
      error: `Não foi possível detectar saldo suficiente de ${shortToken} após a conversão. Os tokens convertidos podem estar na sua carteira — verifique e tente novamente em alguns segundos.`,
    };
  }

  // ─── Add Liquidity (with retry for transient Privy "initializing" errors) ───
  onProgress?.('add-liquidity', 'start');
  let addRes: Awaited<ReturnType<typeof addLiquidityToPool>> | null = null;
  const MAX_ATTEMPTS = 3;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    addRes = await addLiquidityToPool(signLegacyTx, walletAddress, poolKey, finalA, finalB);
    if (addRes.success) break;
    const errMsg = (addRes.error || '').toLowerCase();
    const isInitErr = errMsg.includes('inicializando') || errMsg.includes('initializing') || errMsg.includes('not ready');
    if (isInitErr && attempt < MAX_ATTEMPTS) {
      console.warn(`[MeteoraZapIn] addLiquidity attempt ${attempt} failed (Privy not ready), retrying in 1s...`);
      await new Promise(r => setTimeout(r, 1000));
      continue;
    }
    break;
  }
  if (!addRes || !addRes.success) {
    return {
      success: false,
      txHashes,
      amountADeposited: finalA,
      amountBDeposited: finalB,
      error: `Conversões realizadas, mas falha ao depositar na liquidez: ${addRes?.error || 'erro desconhecido'}. Os tokens convertidos estão na sua carteira.`,
    };
  }
  if (addRes.txHash) txHashes.push(addRes.txHash);
  if (addRes.txHash) onSignatureSent?.(addRes.txHash);
  onProgress?.('add-liquidity', 'done');

  return {
    success: true,
    txHashes,
    amountADeposited: finalA,
    amountBDeposited: finalB,
  };
}

/**
 * Quick helper: read SOL balance in lamports → SOL.
 */
export async function fetchSolBalanceForZap(walletAddress: string): Promise<number> {
  try {
    const conn = getConnection();
    const lamports = await conn.getBalance(new PublicKey(walletAddress));
    return lamports / LAMPORTS_PER_SOL;
  } catch {
    return 0;
  }
}

export { getSourceUsdPrice };

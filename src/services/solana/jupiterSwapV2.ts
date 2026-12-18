/**
 * Jupiter Swap V2 (Meta-Aggregator: GET /order + POST /execute), used only for the
 * stocks and ETFs flagged `swapV2` in the catalog. Everything else stays on /swap/v1.
 *
 * Nothing here signs on its own: the caller passes the wallet signer, and the signed
 * order goes back through the server proxy, which lands it.
 */
import { VersionedTransaction } from '@solana/web3.js';
import { baseUnitsToScaledUiAmount } from './scaledUiAmount';
import type { JupiterQuoteResponse, JupiterSwapResult, QuoteResult } from './jupiterService';
import { uiT, type MessageKey } from '@/lib/i18n/messages';

export type JupiterProxyCall = (
  endpoint: string,
  params: Record<string, any>,
  timeoutMs?: number,
  priority?: boolean,
) => Promise<any>;

export interface SwapV2Order {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold?: string;
  priceImpactPct?: string;
  /** Base64 transaction; null without taker, "" when the router quoted but could not build. */
  transaction: string | null;
  requestId: string;
  router?: string;
  swapType?: string;
  feeBps?: number;
  feeMint?: string;
  /** Unix seconds; present on market-maker (RFQ) quotes. */
  expireAt?: string | number;
  errorCode?: number;
  errorMessage?: string;
  routePlan?: JupiterQuoteResponse['routePlan'];
}

export interface SwapV2Context {
  order: SwapV2Order;
  taker?: string;
  inputDecimals: number;
  outputDecimals: number;
  inputMultiplier: number;
  outputMultiplier: number;
  /** Local time the order was received, for aggregator orders without expireAt. */
  receivedAt: number;
}

/** Stable codes; the text shown to the user comes from the app's PT/EN messages. */
export type SwapV2ErrorCode =
  | 'SWAP_V2_NO_ROUTE'
  | 'SWAP_V2_USDC_ONLY'
  | 'SWAP_V2_PRICE_CHANGED'
  | 'SWAP_V2_INSUFFICIENT_FUNDS'
  | 'SWAP_V2_MIN_AMOUNT'
  | 'SWAP_V2_EXPIRED'
  | 'SWAP_V2_FAILED';

const MESSAGE_KEYS: Record<SwapV2ErrorCode, MessageKey> = {
  SWAP_V2_NO_ROUTE: 'swap.v2.noRoute',
  SWAP_V2_USDC_ONLY: 'swap.v2.usdcOnly',
  SWAP_V2_PRICE_CHANGED: 'swap.v2.priceChanged',
  SWAP_V2_INSUFFICIENT_FUNDS: 'swap.v2.insufficientFunds',
  SWAP_V2_MIN_AMOUNT: 'swap.v2.minAmount',
  SWAP_V2_EXPIRED: 'swap.v2.expired',
  SWAP_V2_FAILED: 'swap.v2.failed',
};

export const swapV2Message = (code: SwapV2ErrorCode): string => uiT(MESSAGE_KEYS[code]);

export class SwapV2Error extends Error {
  code: SwapV2ErrorCode;
  constructor(code: SwapV2ErrorCode) {
    super(swapV2Message(code));
    this.code = code;
    this.name = 'SwapV2Error';
  }
}

/** A fresh order may be at most this much worse than what the user saw before we stop and ask again. */
export const SWAP_V2_MAX_REQUOTE_LOSS = 0.005;
const AGGREGATOR_ORDER_TTL_MS = 25_000;
const EXPIRY_MARGIN_MS = 3_000;

export function isSwapV2OrderExpired(ctx: SwapV2Context, now = Date.now()): boolean {
  const expireAt = Number(ctx.order.expireAt);
  if (Number.isFinite(expireAt) && expireAt > 0) return expireAt * 1000 - now < EXPIRY_MARGIN_MS;
  return now - ctx.receivedAt > AGGREGATOR_ORDER_TTL_MS;
}

export async function fetchSwapV2Order(
  callProxy: JupiterProxyCall,
  params: { inputMint: string; outputMint: string; amount: string; taker?: string },
  priority = false,
): Promise<SwapV2Order> {
  const body: Record<string, string> = {
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: params.amount,
  };
  if (params.taker) body.taker = params.taker;
  const data = await callProxy('order', body, 12000, priority);
  const order = data?.order as SwapV2Order | undefined;
  if (!order || !order.requestId || !(Number(order.outAmount) > 0)) throw new SwapV2Error('SWAP_V2_NO_ROUTE');
  return order;
}

const ROUTER_LABELS: Record<string, string> = { metis: 'Jupiter', jupiterz: 'JupiterZ', dflow: 'DFlow', okx: 'OKX' };

export interface SwapV2QuoteInput {
  callProxy: JupiterProxyCall;
  inputSymbol: string;
  outputSymbol: string;
  inputMint: string;
  outputMint: string;
  inputDecimals: number;
  outputDecimals: number;
  inputMultiplier: number;
  outputMultiplier: number;
  amountIn: number;
  amountRaw: string;
  taker?: string;
  priority?: boolean;
}

export function swapV2QuoteFromOrder(input: Omit<SwapV2QuoteInput, 'callProxy' | 'priority'>, order: SwapV2Order): QuoteResult {
  const outputAmount = baseUnitsToScaledUiAmount(order.outAmount, input.outputDecimals, input.outputMultiplier);
  const minimumReceived = baseUnitsToScaledUiAmount(
    order.otherAmountThreshold || order.outAmount,
    input.outputDecimals,
    input.outputMultiplier,
  );
  // /order reports a loss as a negative fraction; a gain is not an impact.
  const reported = Number(order.priceImpactPct);
  const priceImpact = Number.isFinite(reported) ? Math.max(0, -reported) : null;
  const rawQuote = {
    inputMint: order.inputMint,
    outputMint: order.outputMint,
    inAmount: order.inAmount,
    outAmount: order.outAmount,
    otherAmountThreshold: order.otherAmountThreshold || order.outAmount,
    swapMode: 'ExactIn',
    slippageBps: 0,
    priceImpactPct: String(priceImpact ?? 0),
    routePlan: [],
    // Marks the wire quote so it can never be sent to the /swap/v1 builder.
    swapV2: true,
  } as JupiterQuoteResponse & { swapV2: true };
  return {
    inputAmount: input.amountIn,
    outputAmount,
    inputSymbol: input.inputSymbol.toUpperCase(),
    outputSymbol: input.outputSymbol.toUpperCase(),
    priceImpact,
    fee: 0,
    feeUsd: 0,
    minimumReceived,
    route: [ROUTER_LABELS[String(order.router || '').toLowerCase()] || 'Jupiter'],
    rawQuote,
    source: 'jupiter-v2',
    jupiterFeeBps: Number.isFinite(Number(order.feeBps)) ? Number(order.feeBps) : undefined,
    swapV2: {
      order,
      taker: input.taker,
      inputDecimals: input.inputDecimals,
      outputDecimals: input.outputDecimals,
      inputMultiplier: input.inputMultiplier,
      outputMultiplier: input.outputMultiplier,
      receivedAt: Date.now(),
    },
  };
}

export async function getSwapV2Quote(input: SwapV2QuoteInput): Promise<QuoteResult> {
  const order = await fetchSwapV2Order(
    input.callProxy,
    { inputMint: input.inputMint, outputMint: input.outputMint, amount: input.amountRaw, taker: input.taker },
    input.priority,
  );
  return swapV2QuoteFromOrder(input, order);
}

function orderBuildError(order: SwapV2Order): SwapV2ErrorCode {
  const text = String(order.errorMessage || '').toLowerCase();
  if (order.errorCode === 1 || text.includes('insufficient')) return 'SWAP_V2_INSUFFICIENT_FUNDS';
  if (text.includes('minimum') || text.includes('below')) return 'SWAP_V2_MIN_AMOUNT';
  return 'SWAP_V2_NO_ROUTE';
}

// /execute codes that mean the order or its quote aged out before landing.
const EXPIRED_EXECUTE_CODES = new Set([-1, -1004, -1005, -2003]);

/**
 * Signs and lands a V2 order. The price is only valid for a few seconds, so an order that
 * has no transaction yet or is about to expire is requested again first; if the new price
 * is materially worse than what the user confirmed, nothing is signed.
 */
export async function executeSwapV2(
  callProxy: JupiterProxyCall,
  quote: QuoteResult,
  userPublicKey: string,
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
  onSignatureSent?: (txSignature: string) => void,
): Promise<JupiterSwapResult & { code?: SwapV2ErrorCode; updatedOutputAmount?: number }> {
  const ctx = quote.swapV2;
  if (!ctx) return { success: false, error: swapV2Message('SWAP_V2_FAILED'), code: 'SWAP_V2_FAILED' };
  const confirmedOut = Number(ctx.order.outAmount);
  const fail = (code: SwapV2ErrorCode, extra: Record<string, unknown> = {}) => ({
    success: false as const,
    error: swapV2Message(code),
    code,
    ...extra,
  });

  let order = ctx.order;
  let current: SwapV2Context = ctx;
  for (let attempt = 0; attempt < 2; attempt++) {
    const needsOrder =
      attempt > 0 || !order.transaction || current.taker !== userPublicKey || isSwapV2OrderExpired(current);
    if (needsOrder) {
      try {
        order = await fetchSwapV2Order(
          callProxy,
          { inputMint: ctx.order.inputMint, outputMint: ctx.order.outputMint, amount: ctx.order.inAmount, taker: userPublicKey },
          true,
        );
      } catch (err: any) {
        return fail(err instanceof SwapV2Error ? err.code : 'SWAP_V2_NO_ROUTE');
      }
      current = { ...ctx, order, taker: userPublicKey, receivedAt: Date.now() };
      const freshOut = Number(order.outAmount);
      if (!(freshOut >= confirmedOut * (1 - SWAP_V2_MAX_REQUOTE_LOSS))) {
        return fail('SWAP_V2_PRICE_CHANGED', {
          updatedOutputAmount: baseUnitsToScaledUiAmount(order.outAmount, ctx.outputDecimals, ctx.outputMultiplier),
        });
      }
    }
    if (!order.transaction) return fail(orderBuildError(order));

    let signedBase64: string;
    try {
      const transaction = VersionedTransaction.deserialize(Buffer.from(order.transaction, 'base64'));
      // The transaction is sent exactly as Jupiter built it: market-maker routes add
      // their own signature at /execute, so it must not be rebuilt or re-blockhashed.
      const signed = await signTransaction(transaction);
      signedBase64 = Buffer.from(signed.serialize()).toString('base64');
    } catch (signErr: any) {
      const msg = String(signErr?.message || '').toLowerCase();
      if (msg.includes('rejected') || msg.includes('cancel')) {
        return { success: false, error: uiT('tx.cancelledByUser') };
      }
      return { success: false, error: swapV2Message('SWAP_V2_FAILED') };
    }

    let result: any;
    try {
      const data = await callProxy('execute', { signedTransaction: signedBase64, requestId: order.requestId }, 70000);
      result = data?.result;
    } catch (execErr: any) {
      console.error('[SwapV2] execute failed:', execErr);
      return fail('SWAP_V2_FAILED');
    }

    const signature = typeof result?.signature === 'string' && result.signature ? result.signature : undefined;
    if (result?.status === 'Success' && signature) {
      try { onSignatureSent?.(signature); } catch (cbErr) { console.warn('[SwapV2] onSignatureSent callback error:', cbErr); }
      return { success: true, txSignature: signature };
    }
    console.warn('[SwapV2] execute not successful:', result?.code, result?.error);
    if (EXPIRED_EXECUTE_CODES.has(Number(result?.code)) && attempt === 0) continue;
    if (EXPIRED_EXECUTE_CODES.has(Number(result?.code))) return fail('SWAP_V2_EXPIRED', { txSignature: signature });
    return fail('SWAP_V2_FAILED', { txSignature: signature });
  }
  return fail('SWAP_V2_EXPIRED');
}

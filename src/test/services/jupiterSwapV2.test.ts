import { needsUsdcForStock } from '@/config/xstocks';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { VersionedTransaction } from '@solana/web3.js';
import { jupiterService } from '@/services/solana/jupiterService';
import { buildScaledUiMintData } from '@/services/solana/scaledUiAmount';
import { XSTOCKS, isSwapV2Mint } from '@/config/xstocks';
import { displayAssetTicker, displayAssetText } from '@/lib/assetDisplay';
import { getAssetRiskKind } from '@/components/legal/AssetRiskNotice';

vi.mock('@/services/solana/rpc', () => {
  const connection = { getMultipleAccountsInfo: async () => [] };
  return { getSolanaRpcUrl: () => 'http://localhost:8899', getSolanaConnection: () => connection };
});

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const MCD = 'XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2';
const MELI = 'EWwdgGshGngcMpDV34pWZRSu5bkAuiKuKTTHKQ8ondo';
const WALLET = '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1';

type Call = { endpoint: string; params: Record<string, string> };
let calls: Call[];
let nextOrder: (params: Record<string, string>) => Record<string, unknown>;
let executeResult: Record<string, unknown>;

const order = (params: Record<string, string>, outAmount: string, extra: Record<string, unknown> = {}) => ({
  inputMint: params.inputMint, outputMint: params.outputMint, inAmount: params.amount, outAmount,
  otherAmountThreshold: outAmount, priceImpactPct: '-0.002', feeBps: 10, feeMint: USDC, router: 'jupiterz',
  requestId: 'req-12345678', transaction: params.taker ? 'AQID' : null, ...extra,
});

beforeEach(() => {
  calls = [];
  executeResult = { status: 'Success', signature: 'sig111', code: 0 };
  nextOrder = (params) => order(params, '34000000');
  vi.spyOn(jupiterService.getConnection(), 'getMultipleAccountsInfo').mockImplementation(async (keys) =>
    keys.map(() => ({ data: Buffer.from(buildScaledUiMintData({ multiplier: 1 })) })) as any,
  );
  vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
    const { endpoint, params } = JSON.parse(options.body);
    calls.push({ endpoint, params });
    const body = endpoint === 'order' ? { order: nextOrder(params) }
      : endpoint === 'execute' ? { result: executeResult }
      : { inputMint: params.inputMint, outputMint: params.outputMint, inAmount: params.amount, outAmount: '1000000', otherAmountThreshold: '990000', priceImpactPct: '0', routePlan: [] };
    return { ok: true, status: 200, headers: new Headers(), json: async () => body };
  }));
  vi.spyOn(VersionedTransaction, 'deserialize').mockReturnValue({ serialize: () => new Uint8Array([9, 9, 9]) } as any);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Jupiter Swap V2 routing', () => {
  it('every stock and ETF uses the V2 route; crypto does not', () => {
    const v2Only = XSTOCKS.filter((s) => s.swapV2Only).map((s) => s.ticker).sort();
    expect(v2Only).toEqual(['COST', 'CRCL', 'GME', 'IBIT', 'INTC', 'KO', 'LLY', 'MCD', 'MELI', 'ORCL', 'PBR', 'PEP', 'SOXX', 'TSM', 'UBER', 'UNH', 'USO', 'WMT']);
    expect(XSTOCKS).toHaveLength(51);
    expect(XSTOCKS.every((s) => isSwapV2Mint(s.mint))).toBe(true);
    expect(isSwapV2Mint(USDC)).toBe(false);
    expect(isSwapV2Mint(jupiterService.getTokenMint('SOL'))).toBe(false);
  });

  it('new stocks show the original ticker and Ondo tokens get their own notice', () => {
    expect(displayAssetTicker('MCDx')).toBe('MCD');
    expect(displayAssetText('Comprar MELIx com 100 USDC')).toBe('Comprar MELI com 100 USDC');
    expect(getAssetRiskKind('MELIx')).toBe('ondoStock');
    expect(getAssetRiskKind('MCDx')).toBe('xstock');
  });

  it('buying a Backed stock and selling an Ondo stock quote through /order with Jupiter fee', async () => {
    const buy = await jupiterService.getQuote('USDC', 'MCDx', 100);
    expect(calls.at(-1)).toMatchObject({ endpoint: 'order', params: { inputMint: USDC, outputMint: MCD, amount: '100000000' } });
    expect(buy).toMatchObject({ source: 'jupiter-v2', outputAmount: 0.34, jupiterFeeBps: 10 });
    expect(buy?.priceImpact).toBeCloseTo(0.002, 6);

    nextOrder = (params) => order(params, '83000000');
    const sell = await jupiterService.getQuote('MELIx', 'USDC', 2);
    expect(calls.at(-1)).toMatchObject({ endpoint: 'order', params: { inputMint: MELI, outputMint: USDC, amount: '2000000000' } });
    expect(sell).toMatchObject({ source: 'jupiter-v2', outputAmount: 83 });
  });

  it('crypto keeps the /swap/v1 quote path and earlier stocks move to V2', async () => {
    const crypto = await jupiterService.getQuote('SOL', 'USDC', 1);
    expect(calls.at(-1)?.endpoint).toBe('quote');
    expect(crypto?.source).toBe('jupiter');
    await jupiterService.getQuote('USDC', 'UNI', 10);
    expect(calls.at(-1)?.endpoint).toBe('quote');
    // Kamino USDC redemption swaps syrupUSDC back to USDC: still the earlier path.
    await jupiterService.getQuote('SYRUPUSDC', 'USDC', 5, 150);
    expect(calls.at(-1)?.endpoint).toBe('quote');
    const stock = await jupiterService.getQuote('USDC', 'NVDAx', 10);
    expect(calls.at(-1)?.endpoint).toBe('order');
    expect(stock?.source).toBe('jupiter-v2');
  });

  it('basket legs keep /swap/v1 for the stocks that have that path', async () => {
    const leg = await jupiterService.getQuote('USDC', 'NVDAx', 10, 50, { jupiterOnly: true, userPublicKey: WALLET });
    expect(calls.at(-1)?.endpoint).toBe('quote');
    expect(leg?.source).toBe('jupiter');
    expect(calls.some((c) => c.endpoint === 'order')).toBe(false);
  });

  it('Ondo stocks only trade against USDC: any other token is refused before asking for a quote', async () => {
    for (const [from, to] of [['XRP', 'MELIx'], ['SOL', 'PBRx'], ['USDT', 'IBITx'], ['MELIx', 'SOL']] as const) {
      await expect(jupiterService.getQuote(from, to, 10)).rejects.toMatchObject({ code: 'SWAP_V2_USDC_ONLY' });
    }
    expect(calls).toEqual([]);
    expect(needsUsdcForStock('XRP', 'MELIx')).toBe(true);
    expect(needsUsdcForStock('MELIx', 'SOL')).toBe(true);
    expect(needsUsdcForStock('USDC', 'MELIx')).toBe(false);
    expect(needsUsdcForStock('', 'MELIx')).toBe(false);
    // Backed stocks keep accepting any token.
    expect(needsUsdcForStock('SOL', 'MCDx')).toBe(false);
    await expect(jupiterService.getQuote('SOL', 'MCDx', 1)).resolves.toBeTruthy();
  });

  it('a missing route becomes a clear message instead of a technical error', async () => {
    nextOrder = () => ({ noRoute: true }) as any;
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, headers: new Headers(), json: async () => ({ noRoute: true }) })));
    await expect(jupiterService.getQuote('USDC', 'MELIx', 100)).rejects.toMatchObject({ code: 'SWAP_V2_NO_ROUTE' });
  });

  it('signs the order as built and lands it through /execute, never /swap/v1', async () => {
    const quote = await jupiterService.getQuote('USDC', 'MCDx', 100, 50, { userPublicKey: WALLET });
    const sign = vi.fn(async (tx: VersionedTransaction) => tx);
    const sent = vi.fn();
    const result = await jupiterService.executeSwap(quote!, WALLET, sign, sent);
    expect(result).toMatchObject({ success: true, txSignature: 'sig111' });
    expect(sign).toHaveBeenCalledTimes(1);
    expect(sent).toHaveBeenCalledWith('sig111');
    expect(calls.at(-1)).toMatchObject({ endpoint: 'execute', params: { requestId: 'req-12345678' } });
    expect(calls.some((c) => c.endpoint === 'swap')).toBe(false);
  });

  it('never signs when the refreshed price is worse than the one the user confirmed', async () => {
    const quote = await jupiterService.getQuote('USDC', 'MCDx', 100); // no taker: a fresh order is required
    nextOrder = (params) => order(params, '33000000'); // about 3% worse
    const sign = vi.fn(async (tx: VersionedTransaction) => tx);
    const result = await jupiterService.executeSwap(quote!, WALLET, sign);
    expect(result).toMatchObject({ success: false, code: 'SWAP_V2_PRICE_CHANGED', updatedOutputAmount: 0.33 });
    expect(sign).not.toHaveBeenCalled();
    expect(calls.some((c) => c.endpoint === 'execute')).toBe(false);
  });

  it('an expired quote is requested again once, at a price within tolerance', async () => {
    const quote = await jupiterService.getQuote('USDC', 'MCDx', 100, 50, { userPublicKey: WALLET });
    let executions = 0;
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      const { endpoint, params } = JSON.parse(options.body);
      calls.push({ endpoint, params });
      const body = endpoint === 'order' ? { order: order(params, '33990000') }
        : { result: ++executions === 1 ? { status: 'Failed', code: -2003, error: 'Quote expired' } : { status: 'Success', signature: 'sig222', code: 0 } };
      return { ok: true, status: 200, headers: new Headers(), json: async () => body };
    }));
    const result = await jupiterService.executeSwap(quote!, WALLET, async (tx) => tx);
    expect(result).toMatchObject({ success: true, txSignature: 'sig222' });
    expect(executions).toBe(2);
  });

  it('V2 quotes never enter grouped /swap/v1 transactions', async () => {
    const quote = await jupiterService.getQuote('USDC', 'MCDx', 100);
    expect(await jupiterService.buildSwapTransaction(quote!, WALLET)).toMatchObject({ ok: false });
    expect(await jupiterService.buildSwapTransaction(quote!.rawQuote!, WALLET)).toMatchObject({ ok: false });
    expect(calls.some((c) => c.endpoint === 'swap')).toBe(false);
  });
});

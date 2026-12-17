import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { getLogoForSymbol } from '@/config/tokenLogos';
import { jupiterService, registerTokenMint } from '@/services/solana/jupiterService';
import { resolveToken } from '@/services/solana/jupiterTokenCache';
import { useJupiterTokenList } from '@/hooks/useJupiterTokenList';
import { buildScaledUiMintData } from '@/services/solana/scaledUiAmount';
import { isWhaileAsset, whaileSwapSymbol } from '@/config/whaileAssets';
import { isLowLiquiditySwapToken } from '@/config/swapTokenCatalog';

vi.mock('@/services/solana/rpc', () => {
  const connection = { getMultipleAccountsInfo: async () => [] };
  return { getSolanaRpcUrl: () => 'http://localhost:8899', getSolanaConnection: () => connection };
});

const EXPECTED = [
  ['XRP', '6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2', 6],
  ['ONDO', 'ondohH8Vssxiqcy5u6Efi4AYN17KZrzQtv2a91dnrgW', 8],
  ['LINK', 'LinkhB3afbBKb2EQQu7s7umdZceV3wcvAUJhQAfQ23L', 9],
  ['AVAX', 'KgV1GvrHQmRBY8sHQQeUKwTm2r2h8t4C8qt12Cw1HVE', 8],
  ['AAVE', 'AavE1kKKnesPw4MuRJmJ9jZs9QzEE8CPxQ3ViczUDfc1', 8],
  ['UNI', 'uniHfuPhEQSrtpzXpJZDCSq53yaejKKpNhFUiKoHKHV', 8],
  ['TRX', 'GbbesPbaYh5uiAZSYNXTc7w9jty1rpg3P9L4JeN4LkKc', 6],
  ['SUI', 'suifhC9gU1VbJAPYPTBkHJyyyStKGLLYPVDTmPoqbvA', 8],
  ['ENA', '72QvBVwpxqmheEPfaCwWSWqEFsUy3rhWt6JhQBMNTwD1', 9],
  ['RENDER', 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof', 8],
  ['XMR', 'WXMRyRZhsa19ety5erZhHg4N3xj3EVN92u94422teJp', 12],
  ['ZEC', 'A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS', 8],
  ['wNEAR', '3ZLekZYq2qkZiSpnSvabjit34tUkjSwD1JFuW9as9wBG', 9],
] as const;

beforeEach(() => {
  vi.spyOn(jupiterService.getConnection(), 'getMultipleAccountsInfo').mockImplementation(async (keys) =>
    keys.map(() => ({ data: Buffer.from(buildScaledUiMintData({ multiplier: 1 })) })) as any,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Curated manual swap tokens', () => {
  it('UNI bought before the change stays visible and sellable under its previous mint', async () => {
    const legacy = '8FU95xFJhUUkyyCLU13HSzDLs7oC4QZdXQHL6SCeab36';
    expect(SOLANA_KNOWN_TOKENS.find(t => t.address === legacy)).toMatchObject({ symbol: 'wUNI', decimals: 8 });
    expect(resolveToken(legacy)).toMatchObject({ symbol: 'wUNI', decimals: 8 });
    expect(jupiterService.getTokenMint('wUNI')).toBe(legacy);
    expect(isWhaileAsset('wUNI')).toBe(false);
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      const { params } = JSON.parse(options.body);
      return { ok: true, json: async () => ({ inputMint: params.inputMint, outputMint: params.outputMint, inAmount: params.amount, outAmount: '1000000', otherAmountThreshold: '990000', priceImpactPct: '0', routePlan: [] }) };
    }));
    const selling = await jupiterService.getQuote('wUNI', 'USDC', 1);
    expect(selling?.rawQuote?.inputMint).toBe(legacy);
    expect(selling?.source).toBe('jupiter');
  });
  it('RNDR still resolves to the RENDER mint and AVAX is flagged as low liquidity', () => {
    expect(jupiterService.getTokenMint('RNDR')).toBe('rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof');
    expect(whaileSwapSymbol('RNDR')).toBe('RENDER');
    expect(jupiterService.getTokenMint('AVAX')).toBe('KgV1GvrHQmRBY8sHQQeUKwTm2r2h8t4C8qt12Cw1HVE');
    expect(isLowLiquiditySwapToken('avax')).toBe(true);
    expect(isLowLiquiditySwapToken('UNI')).toBe(false);
  });
  it('NEAR resolves to the registered wNEAR mint', () => {
    expect(jupiterService.getTokenMint('NEAR')).toBe('3ZLekZYq2qkZiSpnSvabjit34tUkjSwD1JFuW9as9wBG');
    expect(jupiterService.findTokenBySymbol('near')).toMatchObject({ symbol: 'wNEAR', decimals: 9 });
  });
  it.each(EXPECTED)('%s keeps its specified mint and decimals across wallet and quote resolution', async (symbol, mint, decimals) => {
    expect(SOLANA_KNOWN_TOKENS.find(t => t.address === mint)).toMatchObject({ symbol, decimals, logoUrl: getLogoForSymbol(symbol) });
    expect(resolveToken(mint)).toMatchObject({ symbol, decimals });
    expect(jupiterService.getTokenMint(symbol)).toBe(mint);
    registerTokenMint(symbol, 'wrong-mint');
    expect(jupiterService.getTokenMint(symbol)).toBe(mint);
    const fetchMock = vi.fn(async (_url, options) => {
      const { params } = JSON.parse(options.body);
      return { ok: true, json: async () => ({ inputMint: params.inputMint, outputMint: params.outputMint, inAmount: params.amount, outAmount: '1000000', otherAmountThreshold: '990000', priceImpactPct: '0', routePlan: [] }) };
    });
    vi.stubGlobal('fetch', fetchMock);
    const paying = await jupiterService.getQuote(symbol, 'USDC', 1);
    expect(paying?.rawQuote?.inputMint).toBe(mint);
    expect(paying?.rawQuote?.inAmount).toBe(String(10 ** decimals));
    const receiving = await jupiterService.getQuote('USDC', symbol, 1);
    expect(receiving?.rawQuote?.outputMint).toBe(mint);
    expect(receiving?.outputAmount).toBe(1000000 / 10 ** decimals);
  });

  it('SNDKx quotes convert 8x UI amounts to raw input and scale received output', async () => {
    const mint = jupiterService.getTokenMint('SNDKx')!;
    vi.mocked(jupiterService.getConnection().getMultipleAccountsInfo).mockImplementation(async (keys) =>
      keys.map((key) => ({
        data: Buffer.from(buildScaledUiMintData({ multiplier: key.toBase58() === mint ? 8 : 1 })),
      })) as any,
    );
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      const { params } = JSON.parse(options.body);
      // Stocks quote through the Swap V2 order endpoint.
      return { ok: true, status: 200, headers: new Headers(), json: async () => ({ order: { requestId: 'req-12345678', transaction: null, inputMint: params.inputMint, outputMint: params.outputMint, inAmount: params.amount, outAmount: '1000000', otherAmountThreshold: '990000', priceImpactPct: '0' } }) };
    }));

    const paying = await jupiterService.getQuote('SNDKx', 'USDC', 1);
    expect(paying?.rawQuote?.inAmount).toBe('12500000');
    const receiving = await jupiterService.getQuote('USDC', 'SNDKx', 1);
    expect(receiving?.outputAmount).toBe(0.08);
    expect(receiving?.minimumReceived).toBeCloseTo(0.0792, 8);
  });

  it('WXRP resolves to the XRP mint and remains searchable under its alias', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })));
    expect(jupiterService.findTokenBySymbol('WXRP')).toMatchObject({ symbol: 'XRP', address: '6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2', decimals: 6 });
    const { result } = renderHook(() => useJupiterTokenList('wxrp'));
    act(() => result.current.ensureLoaded());
    await waitFor(() => expect(result.current.tokens.map(t => t.address)).toContain('6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2'));
  });
});
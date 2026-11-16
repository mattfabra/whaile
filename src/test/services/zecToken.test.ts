import { describe, it, expect, vi, afterEach } from 'vitest';
import { SWAP_TOKEN_CATALOG } from '@/config/swapTokenCatalog';
import { SYMBOL_TO_ID } from '@/services/crypto/coingeckoApi';
import { getMarketHistoryId } from '../../../supabase/functions/crypto-price-proxy/symbolIds';
import { parseBrlSwap, precalcBrlSwap } from '../../../supabase/functions/alfred-chat/swapPrecalc';
import { detectMarketFocus } from '@/services/alfred/marketFocus';

const mint = 'A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS';
describe('ZEC identity and read-only precalculation', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('registers the requested SPL mint and 8 decimals', () => {
    expect(SWAP_TOKEN_CATALOG.find(t => t.symbol === 'ZEC')).toMatchObject({ address: mint, decimals: 8, name: 'Zcash' });
  });
  it('uses zcash for both market history readers', () => {
    expect(SYMBOL_TO_ID.ZEC).toBe('zcash');
    expect(getMarketHistoryId('zec')).toBe('zcash');
  });
  it('recognizes Zcash and ZEC without changing the operation parser', () => {
    expect(parseBrlSwap('trocar R$ 50 de USDC para Zcash')).toEqual({ brl: 50, from: 'USDC', to: 'ZEC' });
    expect(detectMarketFocus('preço Zcash', 'ZEC tem preço disponível')).toBe('ZEC');
  });
  it('precalculates using the exact mint and decimal precision without signing', async () => {
    const usdc = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ [usdc]: { usdPrice: 1 }, [mint]: { usdPrice: 100 } }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ outAmount: '10000000' }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await precalcBrlSwap('trocar R$ 50 de USDC para ZEC', 5);
    expect(fetchMock.mock.calls[1][0]).toContain(`outputMint=${mint}`);
    expect(result).toMatchObject({ to: 'ZEC', toAmount: 0.1 });
  });
});
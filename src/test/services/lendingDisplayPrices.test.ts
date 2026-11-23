import { describe, expect, it, vi } from 'vitest';
import { createLendingDisplayPriceReader } from '@/services/crypto/lendingDisplayPrices';

vi.mock('@/services/crypto/price/priceStore', () => ({ priceStore: { prices: [] } }));
vi.mock('@/services/solana/mintPriceCache', () => ({ getMintPriceEntries: () => [], requestMintPrices: vi.fn() }));

describe('read-only lending display prices', () => {
  const now = Date.parse('2026-11-23T01:30:00Z');
  it('does not substitute one USD for SOL when every source fails', async () => {
    const read = createLendingDisplayPriceReader({ cached: () => [], requestSol: async () => {}, now: () => now });
    expect(await read(async () => ({ SOL: 0 }))).toEqual({ USDC: 1, USDT: 1 });
  });
  it('uses an observed Jupiter SOL price after an external API failure', async () => {
    let cached: { symbol: string; price: number; lastUpdated: string }[] = [];
    const requestSol = vi.fn(async () => { cached = [{ symbol: 'SOL', price: 150, lastUpdated: new Date(now).toISOString() }]; });
    const read = createLendingDisplayPriceReader({ cached: () => cached, requestSol, now: () => now });
    const result = await read(async () => { throw new Error('429'); });
    expect(result.SOL).toBe(150);
    expect(result.SOL * 5.95).toBe(892.5);
    expect(requestSol).toHaveBeenCalledOnce();
  });
  it('keeps a real internal cached quote without unnecessary Jupiter requests', async () => {
    const requestSol = vi.fn(async () => {});
    const read = createLendingDisplayPriceReader({ cached: () => [{ symbol: 'SOL', price: 140, lastUpdated: new Date(now - 1000).toISOString() }], requestSol, now: () => now });
    expect((await read(async () => ({ SOL: NaN }))).SOL).toBe(140);
    expect(requestSol).not.toHaveBeenCalled();
  });
  it('retains the last successful observation on a subsequent failure', async () => {
    const read = createLendingDisplayPriceReader({ cached: () => [], requestSol: async () => {}, now: () => now });
    expect((await read(async () => ({ SOL: 155 }))).SOL).toBe(155);
    expect((await read(async () => ({ SOL: 0 }))).SOL).toBe(155);
  });
  it('does not display an expired cached quote as a current price', async () => {
    const read = createLendingDisplayPriceReader({ cached: () => [{ symbol: 'SOL', price: 140, lastUpdated: new Date(now - 16 * 60_000).toISOString() }], requestSol: async () => {}, now: () => now });
    expect((await read(async () => ({ SOL: 0 }))).SOL).toBeUndefined();
  });
});
import { describe, it, expect, vi, afterEach } from 'vitest';
import { ensureMintPrices, getMintPrice, parseMintPrices } from '@/services/solana/mintPriceCache';

const mintA = '11111111111111111111111111111111';
const mintB = '22222222222222222222222222222222';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('mint USD prices', () => {
  it('parses v3 USD prices keyed by mint and keeps absent daily change absent', () => {
    const parsed = parseMintPrices({ [mintA]: { usdPrice: 2.5 } }, [mintA], 100);
    expect(parsed.get(mintA)).toEqual({ price: 2.5, updatedAt: 100 });
    expect(parsed.get(mintB)).toBeUndefined();
    expect(3 * (parsed.get(mintA)?.price || 0) * 5).toBe(37.5);
  });
  it('supports v2 and rejects zero, negative, nonfinite and missing prices', () => {
    expect(parseMintPrices({ data: { [mintA]: { price: '1.25' } } }, [mintA]).get(mintA)?.price).toBe(1.25);
    for (const value of [0, -1, 'NaN', Infinity, undefined]) {
      expect(parseMintPrices({ [mintA]: { usdPrice: value } }, [mintA]).size).toBe(0);
    }
  });
  it('batches mints, deduplicates concurrent requests, expires and retains last good value on errors', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ [mintA]: { usdPrice: 2 }, [mintB]: { usdPrice: 7 } }) });
    vi.stubGlobal('fetch', fetcher);
    await Promise.all([ensureMintPrices([mintA, mintB]), ensureMintPrices([mintA])]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(decodeURIComponent(fetcher.mock.calls[0][0])).toContain(`${mintA},${mintB}`);
    expect(getMintPrice(mintA)?.price).toBe(2);
    expect(getMintPrice(mintB)?.price).toBe(7);
    await ensureMintPrices([mintA]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_001);
    fetcher.mockRejectedValue(new Error('offline'));
    await ensureMintPrices([mintA]);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(getMintPrice(mintA)?.price).toBe(2);
  });
});
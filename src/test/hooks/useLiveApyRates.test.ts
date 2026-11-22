import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mock.invoke } } }));
beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-22T02:00:00Z')); });
afterEach(() => vi.useRealTimers());
describe('APY reads survive edge throttling', () => {
  it('handles returned 429 without rejection and shares a one-minute cooldown across consumers', async () => {
    mock.invoke.mockResolvedValue({ data: null, error: new Error('Edge function returned 429: Error, Too Many Requests') });
    const { getLiveApyRates, FALLBACK_APY } = await import('@/hooks/useLiveApyRates');
    expect(await getLiveApyRates()).toEqual(FALLBACK_APY);
    for (let i = 0; i < 20; i++) expect(await getLiveApyRates()).toEqual(FALLBACK_APY);
    expect(mock.invoke).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    await getLiveApyRates();
    expect(mock.invoke).toHaveBeenCalledTimes(2);
  });
  it('retains the last successful rates during throttling rather than dropping the page data', async () => {
    const { getLiveApyRates, FALLBACK_APY } = await import('@/hooks/useLiveApyRates');
    const actual = { ...FALLBACK_APY, fetchedAt: new Date().toISOString(), lending: { usdc: 4.2, usdt: 4.7, sol: 2.3 } };
    mock.invoke.mockResolvedValueOnce({ data: actual, error: null }).mockResolvedValue({ data: null, error: new Error('429') });
    expect(await getLiveApyRates()).toEqual(actual);
    vi.advanceTimersByTime(300_001);
    expect(await getLiveApyRates()).toEqual(actual);
    expect(await getLiveApyRates()).toEqual(actual);
    expect(mock.invoke).toHaveBeenCalledTimes(2);
  });
  it('handles a rejected network request and allows recovery after cooldown', async () => {
    mock.invoke.mockRejectedValueOnce(new Error('network')).mockResolvedValue({ data: null, error: null });
    const { getLiveApyRates, FALLBACK_APY } = await import('@/hooks/useLiveApyRates');
    expect(await getLiveApyRates()).toEqual(FALLBACK_APY);
    vi.advanceTimersByTime(60_000);
    expect(await getLiveApyRates()).toEqual(FALLBACK_APY);
    expect(mock.invoke).toHaveBeenCalledTimes(2);
  });
});
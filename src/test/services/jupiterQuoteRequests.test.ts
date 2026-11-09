import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQuoteRequestGate, JUPITER_BUSY_MESSAGE } from '@/services/solana/jupiterQuoteRequests';

afterEach(() => vi.useRealTimers());
describe('Jupiter quote request control', () => {
  it('screen reads wait transparently for at most two seconds even if proxy suggests thirty', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn(async () => 7);
    gate.pauseReadAfterThrottle(30);
    const pending = gate.run('SOL', request);
    await vi.advanceTimersByTimeAsync(1999);
    expect(request).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toBe(7);
  });

  it('priority signing bypasses screen cooldown and always obtains a new quote', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    gate.pauseReadAfterThrottle(30);
    const request = vi.fn().mockResolvedValueOnce(10).mockResolvedValueOnce(11);
    expect(await gate.runPriority(request)).toBe(10);
    expect(await gate.runPriority(request)).toBe(11);
    expect(request).toHaveBeenCalledTimes(2);
  });
  it('shares concurrent identical requests but fetches anew after completion', async () => {
    const gate = createQuoteRequestGate(Date.now, 0);
    let resolve: (n: number) => void = () => {};
    const fetcher = vi.fn(() => new Promise<number>(r => { resolve = r; }));
    const first = gate.run('SOL-USDC-1', fetcher);
    const second = gate.run('SOL-USDC-1', fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    resolve(100);
    expect(await Promise.all([first, second])).toEqual([100, 100]);
    const fresh = vi.fn(async () => 101);
    expect(await gate.run('SOL-USDC-1', fresh)).toBe(101);
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  it('spaces different valuation quotes instead of launching a burst', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn(async () => 1);
    const pending = [gate.run('A', request), gate.run('B', request), gate.run('C', request)];
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(999);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(request).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all(pending);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('caps an explicit long pause at two seconds rather than failing queued reads', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn(async () => 2);
    gate.pause(30);
    const pending = gate.run('SOL', request);
    await vi.advanceTimersByTimeAsync(1999);
    expect(request).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toBe(2);
  });

  it('retries screen throttling after one and two seconds while sharing identical requests', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn().mockRejectedValueOnce(new Error(JUPITER_BUSY_MESSAGE))
      .mockRejectedValueOnce(new Error(JUPITER_BUSY_MESSAGE)).mockResolvedValueOnce(42);
    const pending = gate.run('USDC-TSLAx', request);
    const shared = gate.run('USDC-TSLAx', request);
    await vi.advanceTimersByTimeAsync(999);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(request).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1999);
    expect(request).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(await Promise.all([pending, shared])).toEqual([42, 42]);
    expect(request).toHaveBeenCalledTimes(3);
  });
});
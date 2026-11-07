import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQuoteRequestGate } from '@/services/solana/jupiterQuoteRequests';

afterEach(() => vi.useRealTimers());
describe('Jupiter quote request control', () => {
  it('first throttled screen read recovers after five seconds even if proxy suggests thirty', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn(async () => 7);
    gate.pauseReadAfterThrottle(30);
    await vi.advanceTimersByTimeAsync(4999);
    await expect(gate.run('SOL', request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await gate.run('SOL', request)).toBe(7);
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

  it('does not send quotes during a 30-second cooldown and recovers afterward', async () => {
    vi.useFakeTimers();
    const gate = createQuoteRequestGate();
    const request = vi.fn(async () => 2);
    gate.pause(30);
    await expect(gate.run('SOL', request)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(29_999);
    await expect(gate.run('USDC', request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await gate.run('SOL', request)).toBe(2);
  });
});
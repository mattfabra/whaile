import { describe, expect, it, vi } from 'vitest';
import { quoteWithFallback } from '../../../supabase/functions/jupiter-proxy/quoteFallback';

describe('read-only Jupiter alternate route', () => {
  it.each([429, 500, 401])('immediately tries lite-api after primary status %s', async (status) => {
    const fallback = vi.fn(async () => new Response(JSON.stringify({ outAmount: '123' }), { status: 200 }));
    const response = await quoteWithFallback(async () => new Response('error', { status }), fallback);
    expect(fallback).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ outAmount: '123' });
  });
  it('tries the alternate when primary networking fails', async () => {
    const fallback = vi.fn(async () => new Response('quote'));
    expect((await quoteWithFallback(async () => { throw new Error('network'); }, fallback)).status).toBe(200);
    expect(fallback).toHaveBeenCalledTimes(1);
  });
  it('preserves primary throttling when the alternate host is unavailable', async () => {
    const response = await quoteWithFallback(async () => new Response('busy', { status: 429 }),
      async () => new Response('retired', { status: 404 }));
    expect(response.status).toBe(429);
    expect(await response.text()).toBe('busy');
  });
  it('does not call the alternate when the primary succeeds', async () => {
    const fallback = vi.fn();
    expect((await quoteWithFallback(async () => new Response('quote'), fallback)).status).toBe(200);
    expect(fallback).not.toHaveBeenCalled();
  });
});
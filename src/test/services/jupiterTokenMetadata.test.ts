import { describe, it, expect, vi, afterEach } from 'vitest';
import { resolveTokenAsync, resolveToken, searchJupiterTokens } from '@/services/solana/jupiterTokenCache';

vi.mock('@/services/solana/jupiterService', () => ({ registerTokenMint: vi.fn() }));
vi.mock('@/services/solana/rpc', () => ({ getSolanaRpcUrl: () => 'http://localhost:8080/rpc' }));
afterEach(() => vi.unstubAllGlobals());

describe('universal token metadata', () => {
  it('resolves exact mint via Jupiter, preserves decimals zero and persists metadata', async () => {
    const mint = '44444444444444444444444444444444';
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => [
      { id: mint, symbol: 'UNIT', name: 'Unit token', decimals: 0, icon: 'https://example.com/unit.png' },
    ] });
    vi.stubGlobal('fetch', fetcher);
    const info = await resolveTokenAsync(mint);
    expect(info?.symbol).toBe('UNIT');
    expect(info?.decimals).toBe(0);
    expect(info?.logoURI).toBe('https://example.com/unit.png');
    expect(resolveToken(mint).name).toBe('Unit token');
    expect(JSON.parse(localStorage.getItem('whaile_token_meta_v1') || '{}')[mint].symbol).toBe('UNIT');
    await resolveTokenAsync(mint);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('falls back to backend Helius DAS when Jupiter does not know the mint', async () => {
    const mint = '55555555555555555555555555555555';
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: { token_info: { symbol: 'DAS', decimals: 8 }, content: { metadata: { name: 'DAS token' }, links: { image: 'https://example.com/das.png' } } } }) });
    vi.stubGlobal('fetch', fetcher);
    const info = await resolveTokenAsync(mint);
    expect(info?.name).toBe('DAS token');
    expect(info?.symbol).toBe('DAS');
    expect(info?.decimals).toBe(8);
    expect(JSON.parse(fetcher.mock.calls[1][1].body).params.id).toBe(mint);
    expect(fetcher.mock.calls[1][0]).toBe('http://localhost:8080/rpc');
  });
  it('searches arbitrary names with the current Jupiter search API', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetcher);
    await searchJupiterTokens('token name');
    expect(fetcher.mock.calls[0][0]).toContain('/tokens/v2/search?query=token%20name');
  });
});
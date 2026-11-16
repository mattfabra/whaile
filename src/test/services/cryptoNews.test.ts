import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchCryptoNews, clearNewsCache, isRealNewsArticle } from '@/services/crypto/cryptoNewsApi';

const real = { id: '1', title: 'Zcash market report', source: 'CoinDesk', date: '2026-11-16T00:00:00Z', url: 'https://www.coindesk.com/markets/report', summary: '', imageUrl: '', sentiment: 'neutral' };
describe('Real market news', () => {
  afterEach(() => { vi.unstubAllGlobals(); clearNewsCache(); });
  it('rejects placeholder links and missing source or date', () => {
    expect(isRealNewsArticle({ ...real, url: '#' })).toBe(false);
    expect(isRealNewsArticle({ ...real, source: '' })).toBe(false);
    expect(isRealNewsArticle({ ...real, date: '' })).toBe(false);
    expect(isRealNewsArticle({ ...real, url: 'javascript:alert(1)' })).toBe(false);
    expect(isRealNewsArticle(real)).toBe(true);
  });
  it('shows no invented articles when a provider fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    expect(await fetchCryptoNews('ZEC')).toEqual([]);
  });
  it('returns validated real articles and shares concurrent reads', async () => {
    const read = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ articles: [real, { ...real, url: '#' }] }) });
    vi.stubGlobal('fetch', read);
    const [first, second] = await Promise.all([fetchCryptoNews('ZEC'), fetchCryptoNews('ZEC')]);
    expect(first).toEqual([real]);
    expect(second).toEqual(first);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
import { describe, it, expect, vi } from 'vitest';
import { isExtremeSentiment, loadEventRadar, relevantEarnings } from '@/services/alfred/eventRadar';
import { readUserMemory } from '@/services/alfred/userMemoryService';
import { loadFearGreed } from '@/services/market/fearGreed';
import { fetchCryptoNews } from '@/services/crypto/cryptoNewsApi';
vi.mock('@/services/market/fearGreed', () => ({ loadFearGreed: vi.fn() }));
vi.mock('@/services/crypto/cryptoNewsApi', async importOriginal => ({ ...await importOriginal<typeof import('@/services/crypto/cryptoNewsApi')>(), fetchCryptoNews: vi.fn() }));
describe('read-only opt-in radar', () => {
  it('does not make provider reads without opt-in', async () => {
    await loadEventRadar(readUserMemory(undefined), []);
    expect(loadFearGreed).not.toHaveBeenCalled(); expect(fetchCryptoNews).not.toHaveBeenCalled();
  });
  it('detects extreme sentiment only in outer bands', () => {
    expect([0, 24, 76, 100].map(isExtremeSentiment)).toEqual([true, true, true, true]);
    expect([25, 55, 75].map(isExtremeSentiment)).toEqual([false, false, false]);
  });
  it('rejects stale, future, non-HTTPS or irrelevant news', () => {
    const article = { id: 'a', title: 'Quarterly results', summary: '', imageUrl: '', source: 'Empresa', date: new Date().toISOString(), sentiment: 'neutral' as const, url: 'https://example.com/results' };
    expect(relevantEarnings([article])).toHaveLength(1);
    expect(relevantEarnings([{ ...article, url: 'http://example.com' }, { ...article, title: 'Promoção' }, { ...article, date: new Date(Date.now() - 8 * 86400000).toISOString() }, { ...article, date: new Date(Date.now() + 86400000).toISOString() }])).toEqual([]);
  });
});
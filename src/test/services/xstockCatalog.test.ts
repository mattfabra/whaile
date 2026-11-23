import { describe, expect, it } from 'vitest';
import { getXStockBySymbol, XSTOCKS } from '@/config/xstocks';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { detectMarketFocus } from '@/services/alfred/marketFocus';

describe('approved xStock identities', () => {
  it('registers Micron MUx with its exact mint and eight decimals', () => {
    const stock = getXStockBySymbol('MU');
    expect(stock).toMatchObject({ symbol: 'MUx', name: 'Micron Technology', mint: 'XsQLZycSZ7QnBBdBXQaTbQdiUcbRqjNJgyBGAMzhHav', decimals: 8 });
    expect(getXStockBySymbol('MUx')).toEqual(stock);
  });
  it('registers SanDisk SNDKx with its exact mint and eight decimals', () => {
    const stock = getXStockBySymbol('SNDK');
    expect(stock).toMatchObject({ symbol: 'SNDKx', name: 'SanDisk', mint: 'Xswbpc8UqU6e1j9QZEWCjBMjyvz4twqD7PCy6j2e7jj', decimals: 8 });
    expect(getXStockBySymbol('SNDKx')).toEqual(stock);
  });
  it('seeds wallet metadata by mint without symbol substitutions', () => {
    for (const symbol of ['MUx', 'SNDKx']) {
      const stock = getXStockBySymbol(symbol);
      expect(stock).toBeDefined();
      if (!stock) return;
      expect(SOLANA_KNOWN_TOKENS.find(t => t.address === stock.mint)).toMatchObject({ symbol, decimals: 8 });
      expect(XSTOCKS.filter(s => s.mint === stock.mint)).toHaveLength(1);
    }
  });
  it('recognizes Micron ticker in read-only chat market cards', () => {
    expect(detectMarketFocus('Qual o preço de MU?', 'A cotação de MUx está disponível.')).toBe('MUx');
  });
  it('recognizes SanDisk company in read-only chat market cards', () => {
    expect(detectMarketFocus('Qual o preço de SanDisk?', 'A cotação de SNDKx está disponível.')).toBe('SNDKx');
  });
});
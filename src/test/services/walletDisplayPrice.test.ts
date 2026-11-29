import { describe, it, expect } from 'vitest';
import { walletDisplayPrice } from '@/services/solana/walletDisplayPrice';
import { XSTOCKS } from '@/config/xstocks';
describe('on-chain token display valuation', () => {
  it.each(['SPCXx', 'SNDKx'])('%s counts the entire on-chain balance at its mint price', symbol => {
    const stock = XSTOCKS.find(s => s.symbol === symbol);
    if (!stock) throw new Error('Missing required stock');
    const price = walletDisplayPrice(stock.mint, stock.symbol, [{ mint: stock.mint, symbol: stock.symbol, price: 100 }, { mint: 'other', symbol: stock.symbol, price: 1 }]);
    expect(price).toBe(100);
    expect(12.345678 * (price ?? 0)).toBeCloseTo(1234.5678);
    expect(stock.decimals).toBe(8);
  });
  it('does not use another mint with the same symbol or fabricate a price on failure', () => {
    expect(walletDisplayPrice('official', 'SPCXx', [{ mint: 'other', symbol: 'SPCXx', price: 999 }])).toBeNull();
    expect(walletDisplayPrice('official', 'SPCXx', [], 0)).toBeNull();
  });
  it('keeps existing observed product valuations as a read-only fallback', () => {
    expect(walletDisplayPrice('receipt', 'jlUSDC', [], 1.2)).toBe(1.2);
    expect(walletDisplayPrice('receipt', 'jlUSDC', [{ mint: 'receipt', symbol: 'jlUSDC', price: 1.21 }], 1.2)).toBe(1.21);
  });
});
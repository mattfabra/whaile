import { describe, it, expect } from 'vitest';
import { bankerObservations } from '@/services/alfred/bankerBriefing';
import { calculatePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
const cash = (value: number) => calculatePortfolioAnalytics([{ id: 'USDC', symbol: 'USDC', assetClass: 'stables', valueUsd: value / 5 }], 5);
describe('banker factual observations', () => {
  it('only highlights idle cash strictly over R$50', () => {
    expect(bankerObservations(cash(50), [], 5).some(s => s.includes('Caixa disponível'))).toBe(false);
    expect(bankerObservations(cash(50.01), [], 5).some(s => s.includes('Caixa disponível'))).toBe(true);
  });
  it('suppresses financial observations when holdings coverage is incomplete', () => {
    expect(bankerObservations({ ...cash(450), complete: false }, [], 5)).toEqual([]);
  });
  it('reports verified accumulated yield only, not projected or unknown gains', () => {
    const position = { productKey: 'jupiter-earn-usdc-main', token: 'USDC', principal: 2000, principalKnown: true, earningsAmount: 100, daysActive: 28 };
    expect(bankerObservations(cash(450), [position], 5).length).toBe(3);
    expect(bankerObservations(cash(450), [{ ...position, principalKnown: false }], 5).length).toBe(2);
  });
});
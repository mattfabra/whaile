import { describe, expect, it } from 'vitest';
import { calculatePortfolioPnl } from '@/services/alfred/portfolioPnl';
describe('historical BRL P/L', () => {
  it('reports signed amounts and weighted total percent', () => {
    const result = calculatePortfolioPnl([{ id: 'a', symbol: 'A', costBrl: 100, currentBrl: 120 }, { id: 'b', symbol: 'B', costBrl: 300, currentBrl: 240 }]);
    expect(result.assets[0].pnlBrl).toBe(20);
    expect(result.assets[0].pnlPct).toBe(20);
    expect(result.assets[1].pnlBrl).toBe(-60);
    expect(result.totalBrl).toBe(-40);
    expect(result.totalPct).toBe(-10);
  });
  it('never pretends unknown or zero cost is profit', () => {
    const result = calculatePortfolioPnl([{ id: 'a', symbol: 'A', currentBrl: 120, costBrl: 0 }]);
    expect(result.complete).toBe(false);
    expect(result.totalBrl).toBeNull();
    expect(result.assets[0].pnlPct).toBeNull();
  });
  it('does not present partial coverage as total P/L', () => {
    const result = calculatePortfolioPnl([{ id: 'a', symbol: 'A', currentBrl: 120, costBrl: 100 }, { id: 'b', symbol: 'B', currentBrl: NaN, costBrl: 40 }]);
    expect(result.assets[0].pnlBrl).toBe(20);
    expect(result.totalBrl).toBeNull();
    expect(result.totalPct).toBeNull();
  });
});
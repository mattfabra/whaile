import { describe, it, expect } from 'vitest';
import { calculatePortfolioAnalytics } from './portfolioAnalytics';
import { buildConcentrationView, excessOverCap } from './rebalancePlan';

describe('buildConcentrationView', () => {
  const a = calculatePortfolioAnalytics([
    { id: 'sol', symbol: 'SOL', assetClass: 'crypto', valueUsd: 700 },
    { id: 'usdc', symbol: 'USDC', assetClass: 'stables', valueUsd: 300 },
  ], 5);
  it('mostra a concentração atual e o impacto de uma queda de 30%', () => {
    const v = buildConcentrationView(a)!;
    expect(v.asset).toBe('SOL');
    expect(v.pct).toBeCloseTo(70);
    expect(v.dropLossBrl).toBeCloseTo(1050);
  });
  it('só calcula excesso para o teto que o usuário escolher', () => {
    const v = buildConcentrationView(a)!;
    expect(excessOverCap(v, 50)).toBeCloseTo(1000);
    expect(excessOverCap(v, 80)).toBe(0);
  });
});

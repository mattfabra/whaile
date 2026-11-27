import { describe, it, expect } from 'vitest';
import { calculatePortfolioAnalytics } from './portfolioAnalytics';
import { buildRebalancePlan } from './rebalancePlan';

describe('buildRebalancePlan', () => {
  it('reduz o maior ativo para 30% e leva o excedente ao caixa', () => {
    const a = calculatePortfolioAnalytics([
      { id: 'sol', symbol: 'SOL', assetClass: 'crypto', valueUsd: 700 },
      { id: 'usdc', symbol: 'USDC', assetClass: 'stables', valueUsd: 300 },
    ], 5);
    const p = buildRebalancePlan(a)!;
    expect(p.asset).toBe('SOL');
    expect(p.moveUsd).toBeCloseTo(400);
    expect(p.moveBrl).toBeCloseTo(2000);
    expect(p.cashAfterPct).toBeCloseTo(70);
  });
  it('não sugere nada quando a carteira está abaixo de 30% por ativo', () => {
    const a = calculatePortfolioAnalytics(['a','b','c','d'].map(id => ({ id, symbol: id, assetClass: 'crypto' as const, valueUsd: 100 })), 5);
    expect(buildRebalancePlan(a)).toBeNull();
  });
});

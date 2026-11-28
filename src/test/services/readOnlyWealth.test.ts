import { describe, expect, it } from 'vitest';
import { parseSimulationRequest, projectYield, observedSimulationApy, calculateExposure, buildReadOnlyAnswer, isVerifiedReadOnlyAnswer, idleCashBriefing } from '@/services/alfred/readOnlyWealth';
import { checkNumericGrounding } from '@/services/alfred/numericGroundingGuard';
import type { UserAssetsSnapshot } from '@/services/alfred/alfredService';
import type { LiveApyRates } from '@/hooks/useLiveApyRates';
import { XSTOCKS } from '@/config/xstocks';

const rates: LiveApyRates = { fetchedAt: new Date().toISOString(), staking: { bsol: 7, jitosol: 8 }, rwa: { ondoUsdy: 5, mapleSyrup: 9, paxg: 0 }, lending: { usdc: 6, usdt: 6, sol: 3 }, source: { ondoUsdy: 'defillama', kaminoUsdt: 'kamino', kaminoSol: 'kamino' } };
const snapshot: UserAssetsSnapshot = { walletStatus: 'connected', solBalance: 0, tokens: [] };
describe('Read-only wealth calculations', () => {
  it('parses R$ 2.000 for 6 months in USDY or Kamino without choosing ambiguous USDC', () => {
    expect(parseSimulationRequest('Se eu colocar R$ 2.000 em USDY ou Kamino por 6 meses, quanto rende por mês?')).toEqual({ amountBrl: 2000, months: 6, products: ['usdy', 'kamino-usdt', 'kamino-sol'] });
    expect(parseSimulationRequest('Simule R$ 2.000 em Kamino USDC por 6 meses')).toBeNull();
  });
  it('uses effective APY, not APY divided by twelve', () => {
    const result = projectYield(2000, 5, 6);
    expect(result?.monthly).toBeCloseTo(8.14824757, 6);
    expect(result?.annual).toBe(100);
    expect(result?.horizonGain).toBeCloseTo(49.39015319, 6);
    expect(result?.finalBrl).toBeCloseTo(2049.39015319, 6);
  });
  it('refuses invalid principal and horizon', () => {
    expect(projectYield(0, 5, 6)).toBeNull(); expect(projectYield(2000, 5, -6)).toBeNull();
    expect(parseSimulationRequest('Simule R$ 2,000.00 em USDY por 6 meses')).toBeNull();
  });
  it('requires per-product observed sources and fresh timestamps', () => {
    expect(observedSimulationApy('usdy', rates)).toBe(5);
    expect(observedSimulationApy('usdy', { ...rates, source: { ondoUsdy: 'fallback' } })).toBeNull();
    expect(observedSimulationApy('usdy', { ...rates, fetchedAt: new Date(0).toISOString() })).toBeNull();
    expect(observedSimulationApy('usdy', { ...rates, fetchedAt: new Date(Date.now() - 16 * 60_000).toISOString() })).toBeNull();
  });
  it('leaves trade and confirmation requests on the existing path', () => {
    for (const question of ['Quero comprar USDY', 'Simule R$ 2.000 em USDY por 6 meses e execute', 'Quanto do meu patrimônio está dolarizado? Troque SOL por USDC']) {
      expect(buildReadOnlyAnswer(question, snapshot, rates)).toBeNull();
    }
  });
  it('separates dollar exposure, stocks and crypto without trusting spoofed symbols', () => {
    const stock = XSTOCKS[0]; if (!stock) throw new Error('Missing stock catalog');
    const exposure = calculateExposure([
      { id: 'native:SOL', symbol: 'SOL', assetClass: 'crypto', valueUsd: 40 },
      { id: stock.mint, symbol: stock.symbol, assetClass: 'rwa', valueUsd: 20 },
      { id: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', assetClass: 'stables', valueUsd: 30 },
      { id: 'spoofed', symbol: 'USDY', assetClass: 'crypto', valueUsd: 10 },
    ], 5, true);
    expect(exposure).toEqual({ complete: true, totalUsd: 100, dollarUsd: 50, cryptoUsd: 50, stocksUsd: 20, unknownUsd: 0, usdBrl: 5 });
  });
  it('keeps incomplete pricing and unidentified positions explicit', () => {
    const exposure = calculateExposure([{ id: 'liquidity:a', symbol: 'pool', assetClass: 'yield', valueUsd: null }], 0, true);
    expect(exposure.complete).toBe(false); expect(exposure.usdBrl).toBeNull();
    expect(calculateExposure([{ id: 'liquidity:a', symbol: 'pool', assetClass: 'yield', valueUsd: 100 }], 5, true).unknownUsd).toBe(100);
  });
  it('only accepts the exact computed answer for the same request and snapshot', () => {
    const current = { ...snapshot, portfolioExposure: { complete: true, totalUsd: 100, dollarUsd: 50, stocksUsd: 20, cryptoUsd: 50, unknownUsd: 0, usdBrl: 5 } };
    const question = 'Quanto do meu patrimônio está dolarizado?';
    const answer = buildReadOnlyAnswer(question, current);
    if (!answer) throw new Error('Missing deterministic answer');
    expect(checkNumericGrounding(answer, current, question).valid).toBe(true);
    expect(isVerifiedReadOnlyAnswer(answer.replace('50%', '99%'), current, question)).toBe(false);
    expect(isVerifiedReadOnlyAnswer(answer, { ...current }, question)).toBe(false);
    expect(isVerifiedReadOnlyAnswer(answer, current, 'Outra pergunta')).toBe(false);
  });
  it('does not rank unrecorded costs as gains', () => {
    const current = { ...snapshot, portfolioPnl: { scope: 'unrealized' as const, complete: false, totalBrl: null, totalPct: null, assets: [{ id: 'sol', symbol: 'SOL', currentBrl: 1000, costBrl: null, pnlBrl: null, pnlPct: null }] } };
    const answer = buildReadOnlyAnswer('Qual ativo mais valorizou?', current);
    expect(answer).not.toBeNull();
    expect(isVerifiedReadOnlyAnswer(answer ?? '', current, 'Qual ativo mais valorizou?')).toBe(true);
  });
  it('briefing flags idle cash only strictly above R$ 50', () => {
    expect(idleCashBriefing(50)).toBeNull(); expect(idleCashBriefing(50.01)).not.toBeNull();
    expect(idleCashBriefing(null)).toBeNull(); expect(idleCashBriefing(NaN)).toBeNull();
  });
});
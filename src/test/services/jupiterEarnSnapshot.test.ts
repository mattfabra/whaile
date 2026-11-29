import { describe, expect, it, vi } from 'vitest';
vi.mock('@/hooks/useLiveApyRates', () => ({ getLiveApyRates: async () => ({ lending: { usdc: 6, usdt: 6, sol: 3 } }) }));
import { buildAlfredUserAssets } from '@/services/alfred/buildUserAssets';
import { JUPITER_EARN } from '@/services/solana/jupiterEarnRules';
const input = {
  walletStatus: 'connected' as const, solBalance: 0,
  tokens: [{ mint: JUPITER_EARN.receipt, symbol: 'jlUSDC', amount: 2, decimals: 6 }, { mint: JUPITER_EARN.asset, symbol: 'USDC', amount: 5, decimals: 6 }],
  earn: { solPrice: 100, brlRate: 5, summary: { totalCurrentUsd: 2.4 }, rwaPositions: [{ productKey: JUPITER_EARN.key, asset: 'Jupiter Lend USDC', balance: 2.4, currentValueUsd: 2.4, apy: Number.NaN, yieldUsd: Number.NaN, daysActive: 0 }], jupiterEarnReadUnavailable: true },
  cryptoPrices: [{ symbol: 'jlUSDC', price: 1.2 }], lendingPositions: [], borrowSnap: null,
};
describe('Jupiter portfolio and chat parity', () => {
  it('counts 2.4 USD claim exactly once and excludes 2 receipt tokens from free funds', () => {
    const snapshot = buildAlfredUserAssets(input);
    expect(snapshot.tokens).toHaveLength(1);
    expect(snapshot.portfolioTotals?.walletUsd).toBe(5);
    expect(snapshot.portfolioTotals?.positionsUsd).toBe(2.4);
    expect(snapshot.portfolioTotals?.totalUsd).toBe(7.4);
    expect(snapshot.positions?.rwa).toHaveLength(0);
    expect(snapshot.positions?.lending?.[0].valueBrl).toBe(12);
  });
  it('preserves unavailable earnings, rate, duration and failed read rather than fabricated zeroes', () => {
    const snapshot = buildAlfredUserAssets(input);
    expect(snapshot.positions?.lending?.[0].earningsUsd).toBeUndefined();
    expect(snapshot.positions?.lending?.[0].apy).toBeUndefined();
    expect(snapshot.positions?.lending?.[0].daysActive).toBeUndefined();
    expect(snapshot.positions?.jupiterEarnReadUnavailable).toBe(true);
  });
  it('exposes known wallet P/L by mint and suppresses a total with unknown position cost', () => {
    const snapshot = buildAlfredUserAssets({ ...input, walletCostBrlByMint: { [JUPITER_EARN.asset]: 20 } });
    const asset = snapshot.portfolioPnl?.assets.find(a => a.id === JUPITER_EARN.asset);
    expect(asset?.currentBrl).toBe(25);
    expect(asset?.pnlBrl).toBe(5);
    expect(asset?.pnlPct).toBe(25);
    expect(snapshot.portfolioPnl?.totalBrl).toBeNull();
    expect(snapshot.portfolioPnl?.assets.some(a => a.id === JUPITER_EARN.receipt)).toBe(false);
  });
  it('adds read-only analytics without changing wallet totals or counting receipt twice', () => {
    const snapshot = buildAlfredUserAssets({ ...input, earn: { ...input.earn, jupiterEarnReadUnavailable: false } });
    expect(snapshot.portfolioTotals?.totalUsd).toBe(7.4);
    expect(snapshot.portfolioAnalytics?.totalUsd).toBe(7.4);
    expect(snapshot.portfolioAnalytics?.classes.find(c => c.key === 'yield')?.valueUsd).toBe(2.4);
    expect(snapshot.portfolioAnalytics?.idleCash.valueUsd).toBe(5);
    expect(snapshot.portfolioAnalytics?.complete).toBe(true);
  });
  it('provides principal, age and signed accumulated earnings in lending, never RWA', () => {
    const snapshot = buildAlfredUserAssets({ ...input, earn: { ...input.earn, rwaPositions: [], lendingPositions: [{ productKey: JUPITER_EARN.key, token: 'USDC', amount: 2.4, apy: 5, principal: 2, principalKnown: true, earningsAmount: .4, firstDepositAt: '2026-11-01T00:00:00Z', daysActive: 28 }] } });
    expect(snapshot.positions?.rwa).toHaveLength(0);
    expect(snapshot.positions?.lending?.[0]).toMatchObject({ principal: 2, earningsAmount: .4, earningsBrl: 2, firstDepositAt: '2026-11-01T00:00:00Z', daysActive: 28, apy: 5 });
    expect(snapshot.portfolioTotals?.totalUsd).toBe(7.4);
  });
});
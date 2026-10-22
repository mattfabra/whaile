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
    expect(snapshot.positions?.rwa?.[0].currentValueBrl).toBe(12);
  });
  it('preserves unavailable earnings, rate, duration and failed read rather than fabricated zeroes', () => {
    const snapshot = buildAlfredUserAssets(input);
    expect(snapshot.positions?.rwa?.[0].yieldUsd).toBeUndefined();
    expect(snapshot.positions?.rwa?.[0].apy).toBeUndefined();
    expect(snapshot.positions?.rwa?.[0].daysActive).toBeUndefined();
    expect(snapshot.positions?.jupiterEarnReadUnavailable).toBe(true);
  });
});
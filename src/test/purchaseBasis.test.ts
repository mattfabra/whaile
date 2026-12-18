import { describe, expect, it, vi } from 'vitest';

vi.mock('@/services/solana/rpc', () => ({ getSolanaConnection: () => ({}) }));
vi.mock('@/services/crypto/coingeckoApi', () => ({ fetchPriceHistory: vi.fn(), fetchJupiterMintHistory: vi.fn() }));

import { computePurchaseBasis, nearestSample } from '@/services/portfolio/purchaseBasis';

const DAY = 86_400_000;
const price = (map: Record<number, number>) => (at: number) => map[at] ?? null;

describe('preço de compra pelo histórico da carteira', () => {
  it('usa o valor pago em dólar e o câmbio do dia da compra', () => {
    const basis = computePurchaseBasis({
      events: [{ at: DAY, delta: 2, stableDelta: -200 }],
      currentAmount: 2,
      isStable: false,
      priceUsdAt: () => 999,
      usdBrlAt: price({ [DAY]: 5 }),
    });
    expect(basis?.avgCostBrl).toBe(500);
    expect(basis?.partial).toBe(false);
  });

  it('usa o preço do dia quando a entrada não foi paga em dólar', () => {
    const basis = computePurchaseBasis({
      events: [{ at: DAY, delta: 4, stableDelta: 0 }],
      currentAmount: 4,
      isStable: false,
      priceUsdAt: price({ [DAY]: 10 }),
      usdBrlAt: price({ [DAY]: 5 }),
    });
    expect(basis?.avgCostBrl).toBe(50);
  });

  it('faz a média de duas compras e mantém a média depois de uma venda', () => {
    const basis = computePurchaseBasis({
      events: [
        { at: DAY, delta: 1, stableDelta: -100 },
        { at: 2 * DAY, delta: 1, stableDelta: -200 },
        { at: 3 * DAY, delta: -1, stableDelta: 300 },
      ],
      currentAmount: 1,
      isStable: false,
      priceUsdAt: () => null,
      usdBrlAt: () => 5,
    });
    expect(basis?.avgCostBrl).toBe(750);
    expect(basis?.purchases).toBe(2);
  });

  it('marca como parcial o saldo anterior ao histórico lido', () => {
    const basis = computePurchaseBasis({
      events: [{ at: DAY, delta: 1, stableDelta: -30 }],
      currentAmount: 3,
      isStable: false,
      priceUsdAt: price({ [DAY]: 20 }),
      usdBrlAt: () => 5,
    });
    expect(basis?.partial).toBe(true);
    // 2 unidades antigas a US$ 20 + 1 comprada por US$ 30 = US$ 70 → R$ 350 / 3.
    expect(basis?.avgCostBrl).toBeCloseTo(350 / 3, 6);
  });

  it('não inventa preço: sem preço ou câmbio do dia, não há resultado', () => {
    const base = { events: [{ at: DAY, delta: 1, stableDelta: 0 }], currentAmount: 1, isStable: false };
    expect(computePurchaseBasis({ ...base, priceUsdAt: () => null, usdBrlAt: () => 5 })).toBeNull();
    expect(computePurchaseBasis({ ...base, priceUsdAt: () => 10, usdBrlAt: () => null })).toBeNull();
  });

  it('dólar digital vale 1 dólar no dia da entrada', () => {
    const basis = computePurchaseBasis({
      events: [{ at: DAY, delta: 100, stableDelta: 100 }],
      currentAmount: 100,
      isStable: true,
      priceUsdAt: () => null,
      usdBrlAt: () => 5.5,
    });
    expect(basis?.avgCostBrl).toBe(5.5);
  });

  it('só aceita amostra de preço dentro da tolerância', () => {
    const series: [number, number][] = [[DAY, 10], [3 * DAY, 30]];
    expect(nearestSample(series, 3 * DAY + 1000, DAY)).toBe(30);
    expect(nearestSample(series, 10 * DAY, DAY)).toBeNull();
  });
});

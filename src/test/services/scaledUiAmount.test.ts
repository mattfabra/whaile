import { describe, expect, it } from 'vitest';
import {
  buildScaledUiMintData,
  effectiveScaledUiMultiplier,
  parseScaledUiAmountConfig,
  parseScaledUiMultiplier,
  resolveScaledDisplayAmount,
  rpcUiAlreadyScaled,
  scaledUiAmountToBaseUnits,
  baseUnitsToScaledUiAmount,
} from '@/services/solana/scaledUiAmount';

/** Cases from backlog: SNDKx 8x, NFLXx 10x, CRWDx 4x, SpaceX PreStocks 5x. */
const CASES = [
  { label: 'SNDKx', multiplier: 8, decimals: 8, rawAtoms: 1_000_000_00 },
  { label: 'NFLXx', multiplier: 10, decimals: 8, rawAtoms: 2_500_000_00 },
  { label: 'CRWDx', multiplier: 4, decimals: 8, rawAtoms: 5_000_000_00 },
  {
    label: 'SpaceX PreStocks',
    mint: 'PreANxuXjsy2pvisWWMNB6YaJNzr7681wJJr2rHsfTh',
    multiplier: 5,
    decimals: 9,
    rawAtoms: 1_000_000_000,
  },
] as const;

describe('scaledUiAmount', () => {
  it('parses ScaledUiAmountConfig TLV from mint account data', () => {
    for (const item of CASES) {
      const data = buildScaledUiMintData({ multiplier: item.multiplier });
      const config = parseScaledUiAmountConfig(data);
      expect(config?.multiplier).toBe(item.multiplier);
      expect(parseScaledUiMultiplier(data)).toBe(item.multiplier);
    }
  });

  it('uses newMultiplier after the effective timestamp', () => {
    const data = buildScaledUiMintData({
      multiplier: 4,
      newMultiplier: 8,
      newMultiplierEffectiveTimestamp: 1_700_000_000,
    });
    const config = parseScaledUiAmountConfig(data)!;
    expect(effectiveScaledUiMultiplier(config, 1_699_999_999)).toBe(4);
    expect(effectiveScaledUiMultiplier(config, 1_700_000_000)).toBe(8);
  });

  it('detects when RPC uiAmount is already scaled (never apply twice)', () => {
    for (const item of CASES) {
      const unscaled = item.rawAtoms / 10 ** item.decimals;
      const scaled = unscaled * item.multiplier;
      expect(rpcUiAlreadyScaled(item.rawAtoms, item.decimals, scaled)).toBe(true);
      expect(rpcUiAlreadyScaled(item.rawAtoms, item.decimals, unscaled)).toBe(false);

      // Prefer RPC scaled; mint multiplier must not multiply again.
      expect(resolveScaledDisplayAmount({
        rawAmount: item.rawAtoms,
        decimals: item.decimals,
        rpcUiAmount: scaled,
        mintMultiplier: item.multiplier,
      })).toBeCloseTo(scaled, 8);

      // RPC unscaled → apply mint multiplier once.
      expect(resolveScaledDisplayAmount({
        rawAmount: item.rawAtoms,
        decimals: item.decimals,
        rpcUiAmount: unscaled,
        mintMultiplier: item.multiplier,
      })).toBeCloseTo(scaled, 8);
    }
  });

  it('converts typed UI amounts to base units and back without multiplying the transfer', () => {
    expect(scaledUiAmountToBaseUnits(1, 8, 8)).toBe(12_500_000);
    expect(scaledUiAmountToBaseUnits(8, 8, 8)).toBe(100_000_000);
    expect(scaledUiAmountToBaseUnits(1, 8, 10)).toBe(10_000_000);
    expect(scaledUiAmountToBaseUnits(1, 8, 4)).toBe(25_000_000);
    expect(scaledUiAmountToBaseUnits(5, 9, 5)).toBe(1_000_000_000);
    expect(baseUnitsToScaledUiAmount(100_000_000, 8, 8)).toBe(8);
    expect(scaledUiAmountToBaseUnits(1.25, 6)).toBe(1_250_000);
  });

  it('applies SpaceX PreStocks mint multiplier once from raw atoms', () => {
    const mint = 'PreANxuXjsy2pvisWWMNB6YaJNzr7681wJJr2rHsfTh';
    const item = CASES.find((entry) => 'mint' in entry && entry.mint === mint)!;
    const data = buildScaledUiMintData({ multiplier: item.multiplier });
    const multiplier = parseScaledUiMultiplier(data)!;
    const display = resolveScaledDisplayAmount({
      rawAmount: item.rawAtoms,
      decimals: item.decimals,
      rpcUiAmount: item.rawAtoms / 10 ** item.decimals,
      mintMultiplier: multiplier,
    });
    expect(display).toBeCloseTo(5, 9);
  });
});

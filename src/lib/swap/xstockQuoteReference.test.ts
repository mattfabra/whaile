import { describe, it, expect } from 'vitest';
import { xstockQuoteUnitPrice } from './xstockQuoteReference';
import { assessPriceImpact } from './priceImpactGuard';

// Read-only live Jupiter quote/Price v3 observations, 2026-11-30. No transactions.
describe('xStock base-unit loss references', () => {
  it('SNDKx split multiplier 8 must not produce a false 87% loss', () => {
    const row = { usdPrice: 89.87442182959784, scaledUiConfig: { multiplier: 1, newMultiplier: 8, usdPricePrescaled: 718.9953746367827 } };
    const quote = { priceImpactFraction: 0.008209563625371334, inputAmount: 10, inputPriceUsd: 1, outputAmount: 0.01378658 };
    expect(assessPriceImpact({ ...quote, outputPriceUsd: row.usdPrice }).level).toBe('blocked');
    const assessment = assessPriceImpact({ ...quote, outputPriceUsd: xstockQuoteUnitPrice(row) });
    expect(assessment.impactPct).toBeCloseTo(0.8209563625371334);
    expect(assessment.valueLossPct).toBeCloseTo(0.8751104134042036);
    expect(assessment.level).toBe('ok');
  });
  it('MUx real quote retains the fraction-to-percent conversion and uses prescaled price', () => {
    const price = xstockQuoteUnitPrice({ usdPrice: 696.3808827209083, scaledUiConfig: { usdPricePrescaled: 696.7372899664704 } });
    const assessment = assessPriceImpact({ priceImpactFraction: 0.007693582237653733, inputAmount: 10, inputPriceUsd: 1, outputAmount: 0.01423441, outputPriceUsd: price });
    expect(price).toBe(696.7372899664704);
    expect(assessment.impactPct).toBeCloseTo(0.7693582237653733);
    expect(assessment.level).toBe('ok');
  });
  it('still blocks genuine impact above 10%', () => {
    expect(assessPriceImpact({ priceImpactFraction: 0.11 }).level).toBe('blocked');
  });
  it('still blocks a genuine value loss greater than 50% in base units', () => {
    expect(assessPriceImpact({ priceImpactFraction: 0.001, inputAmount: 10, inputPriceUsd: 1, outputAmount: 0.005, outputPriceUsd: 718.9953746367827 }).level).toBe('blocked');
  });
  it('never guesses missing scale information', () => {
    expect(xstockQuoteUnitPrice({ usdPrice: 90, scaledUiConfig: { newMultiplier: 8 } })).toBe(0);
    expect(xstockQuoteUnitPrice({ usdPrice: 90 })).toBe(90);
    expect(xstockQuoteUnitPrice({ usdPrice: NaN })).toBe(0);
  });
});
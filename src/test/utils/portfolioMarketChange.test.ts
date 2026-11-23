import { describe, expect, it } from "vitest";
import { portfolioMarketChange, previousMarketValue } from "@/utils/portfolioMarketChange";

describe("portfolio market change", () => {
  it("converts each asset's 24h gain to reais using current-minus-previous, not current times percent", () => {
    const previous = previousMarketValue(110, 10);
    expect(portfolioMarketChange(110, previous ?? 0, 5.95)?.amountBrl).toBeCloseTo(59.5);
  });
  it("converts each asset's 24h loss to a negative BRL amount", () => {
    const previous = previousMarketValue(90, -10);
    expect(portfolioMarketChange(90, previous ?? 0, 5.95)?.amountBrl).toBeCloseTo(-59.5);
  });
  it("does not invent a BRL gain when exchange rate is unavailable", () => {
    expect(portfolioMarketChange(110, 100, 0)).toBeNull();
  });
  it("shows R$10, not R$11, when R$100 becomes R$110", () => {
    expect(portfolioMarketChange(22, 20, 5)).toEqual({ amountBrl: 10, percent: 10 });
  });
  it("calculates losses against the previous value", () => {
    expect(portfolioMarketChange(12, 20, 5)).toEqual({ amountBrl: -40, percent: -40 });
  });
  it("does not manufacture return from a zero baseline", () => {
    expect(portfolioMarketChange(100, 0, 5)).toBeNull();
  });
  it("rejects missing or invalid market changes instead of inflated baselines", () => {
    expect(previousMarketValue(100, undefined)).toBeNull();
    expect(previousMarketValue(100, -100)).toBeNull();
    expect(previousMarketValue(100, NaN)).toBeNull();
  });
  it("reprices current holdings without crediting a projected APY day", () => {
    const previous = previousMarketValue(1000, 0);
    expect(previous).toBe(1000);
    expect(portfolioMarketChange(1000, previous ?? 0, 5)?.amountBrl).toBe(0);
  });
  it("uses BTC market value rather than treating each BTC as one dollar", () => {
    expect(previousMarketValue(0.01 * 100000, 25)).toBe(800);
    expect(portfolioMarketChange(1000, 800, 5)).toEqual({ amountBrl: 1000, percent: 25 });
  });
});
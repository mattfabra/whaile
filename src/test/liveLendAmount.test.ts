import { describe, it, expect } from "vitest";
import { estimateAccrual } from "@/components/portfolio/LiveLendAmount";
describe("estimateAccrual", () => {
  it("cresce exatamente pela taxa a.a. em um ano", () => {
    expect(estimateAccrual(1000, 10, 365 * 24 * 3600 * 1000)).toBeCloseTo(1100, 6);
  });
  it("não cresce sem taxa", () => {
    expect(estimateAccrual(1000, 0, 1e9)).toBe(1000);
  });
});

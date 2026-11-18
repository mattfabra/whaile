import { describe, it, expect } from "vitest";
import { assessPriceImpact } from "./priceImpactGuard";

describe("assessPriceImpact", () => {
  it("bloqueia o caso TTWOx: impacto Jupiter de 99%", () => {
    expect(assessPriceImpact({ priceImpactFraction: 0.99 }).level).toBe("blocked");
  });
  it("bloqueia quando a saída vale muito menos que a entrada", () => {
    const r = assessPriceImpact({ priceImpactFraction: 0.001, inputAmount: 20, inputPriceUsd: 1, outputAmount: 0.00066109, outputPriceUsd: 212 });
    expect(r.level).toBe("blocked");
  });
  it("avisa acima de 3%", () => {
    expect(assessPriceImpact({ priceImpactFraction: 0.05 }).level).toBe("warning");
  });
  it("libera impacto baixo", () => {
    expect(assessPriceImpact({ priceImpactFraction: 0.002 }).level).toBe("ok");
  });
});

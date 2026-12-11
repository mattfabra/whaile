import { describe, expect, it } from "vitest";
import {
  BASKET_BLOCKED_SYMBOLS,
  catalogWeights,
  equalWeights,
  redistributeWeights,
  resolveThemeBasket,
} from "@/lib/theme/themeBasketCatalog";

describe("themeBasketCatalog", () => {
  it("resolves IA/chips/Tesla theme with catalog defaults", () => {
    const theme = resolveThemeBasket("estou bullish em IA, Tesla e chips");
    expect(theme?.id).toBe("ai-chips-tesla");
    const weights = catalogWeights(theme!.assets);
    expect(weights.NVDAx).toBe(40);
    expect(weights.TSLAx).toBe(30);
    expect(weights.AVGOx).toBe(30);
    expect(Object.values(weights).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("blocks high-impact symbols from baskets", () => {
    expect(BASKET_BLOCKED_SYMBOLS.has("CRWDx")).toBe(true);
    expect(BASKET_BLOCKED_SYMBOLS.has("NEEx")).toBe(true);
  });

  it("redistributes equally when unchecking", () => {
    expect(equalWeights(["A", "B", "C"])).toEqual({ A: 34, B: 33, C: 33 });
    const next = redistributeWeights({ A: 40, B: 30, C: 30 }, ["A", "C"], "equal");
    expect(next).toEqual({ A: 50, C: 50 });
  });
});

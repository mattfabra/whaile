import { describe, expect, it } from "vitest";
import { themeBasketBrandColor } from "@/lib/theme/themeBasketColors";

describe("themeBasketBrandColor", () => {
  it("uses brand colors for catalog tickers", () => {
    expect(themeBasketBrandColor("NVDAx")).toBe("#76B900");
    expect(themeBasketBrandColor("TSLAx")).toBe("#E31937");
    expect(themeBasketBrandColor("AVGOx")).toBe("#CC0000");
    expect(themeBasketBrandColor("AMDx")).toBe("#1A1A1A");
    expect(themeBasketBrandColor("PLTRx")).toBe("#8B919A");
    expect(themeBasketBrandColor("GOOGLx")).toBe("#4285F4");
    expect(themeBasketBrandColor("MSFTx")).toBe("#00A4EF");
  });

  it("falls back deterministically for unknown symbols", () => {
    expect(themeBasketBrandColor("UNKNOWN", 0)).toMatch(/^#/);
    expect(themeBasketBrandColor("UNKNOWN", 0)).toBe(themeBasketBrandColor("UNKNOWN", 0));
  });
});

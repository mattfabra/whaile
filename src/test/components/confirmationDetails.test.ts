import { describe, expect, it } from "vitest";
import {
  confirmDetailLabel,
  isLongConfirmValue,
  parseThemeBasketLegs,
  visibleConfirmDetails,
} from "@/components/alfred/confirmationDetails";

describe("confirmationDetails", () => {
  it("hides fee and execution-only keys from the generic list", () => {
    const rows = visibleConfirmDetails(
      {
        de: "10 USDC",
        para: "SOL",
        whaileFee: "0.1%",
        whaileFeeBRL: "R$ 0",
        legsJson: "[]",
        fromMint: "abc",
      },
      "swap",
    );
    expect(rows.map(([k]) => k)).toEqual(["de", "para"]);
  });

  it("uses a custom layout for theme baskets (no generic dump)", () => {
    expect(
      visibleConfirmDetails(
        {
          tema: "IA",
          pagarCom: "USDC",
          total: "100 USDC",
          legsJson: "[]",
          pernas: "NVDAx 40%",
        },
        "theme_basket",
      ),
    ).toEqual([]);
  });

  it("parses basket legs for the structured review", () => {
    const legs = parseThemeBasketLegs({
      legsJson: JSON.stringify([
        { symbol: "NVDAx", weightPct: 40, fromAmount: 40 },
        { symbol: "TSLAx", weightPct: 60, fromAmount: 60 },
      ]),
    });
    expect(legs).toHaveLength(2);
    expect(legs[0]).toMatchObject({ symbol: "NVDAx", weightPct: 40, fromAmount: 40 });
  });

  it("stacks long values and labels known keys", () => {
    expect(isLongConfirmValue("NVDAx 40% (~40 USDC); TSLAx 60% (~60 USDC)")).toBe(true);
    expect(isLongConfirmValue("10 USDC")).toBe(false);
    expect(confirmDetailLabel("de")).toBe("De");
    expect(confirmDetailLabel("impacto")).toBe("Impacto");
  });
});

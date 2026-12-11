import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/components/earn/rwa/investBalance";
import {
  canSpendForBasket,
  defaultSpendOption,
  listSpendOptions,
  maxSpendForBasket,
  spendableBalance,
  THEME_BASKET_SOL_FEE_BUFFER,
} from "@/lib/theme/themeBasketSpend";

describe("themeBasketSpend", () => {
  const tokens = [
    { mint: USDC_MINT, amount: 80, symbol: "USDC" },
    { mint: "spoof", amount: 999, symbol: "USDC" },
    { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", amount: 12, symbol: "JUP" },
  ];

  it("reads USDC by canonical mint and reserves SOL fee buffer", () => {
    expect(spendableBalance("USDC", USDC_MINT, 1, tokens)).toBe(80);
    expect(maxSpendForBasket("SOL", undefined, 1.05, tokens)).toBeCloseTo(
      1.05 - THEME_BASKET_SOL_FEE_BUFFER,
      6,
    );
    expect(canSpendForBasket(80, 80, true)).toBe(true);
    expect(canSpendForBasket(81, 80, true)).toBe(false);
  });

  it("lists spend options with canonical USDC first and relabels spoofed USDC", () => {
    const opts = listSpendOptions(0.5, tokens);
    expect(opts[0]?.mint).toBe(USDC_MINT);
    expect(opts[0]?.symbol).toBe("USDC");
    const spoof = opts.find((o) => o.mint === "spoof");
    expect(spoof?.symbol).not.toBe("USDC");
    expect(defaultSpendOption(opts)?.mint).toBe(USDC_MINT);
  });
});

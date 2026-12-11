import { describe, expect, it } from "vitest";
import { THEME_BASKET_MAX_LEGS } from "@/lib/theme/themeBasketCatalog";
import {
  JITO_MAX_BUNDLE_TXS,
  JITO_TIP_ACCOUNTS_FALLBACK,
  JITO_TIP_LAMPORTS_FLOOR,
  pickRandomTipAccount,
} from "@/services/solana/jitoBundle";
import { PublicKey } from "@solana/web3.js";

describe("jitoBundle constants", () => {
  it("reserves one tip slot so basket legs stay within the Jito 5-tx limit", () => {
    expect(JITO_MAX_BUNDLE_TXS).toBe(5);
    expect(THEME_BASKET_MAX_LEGS).toBe(4);
    expect(THEME_BASKET_MAX_LEGS + 1).toBe(JITO_MAX_BUNDLE_TXS);
  });

  it("keeps a non-trivial tip floor and eight fallback tip accounts", () => {
    expect(JITO_TIP_LAMPORTS_FLOOR).toBeGreaterThanOrEqual(1000);
    expect(JITO_TIP_ACCOUNTS_FALLBACK).toHaveLength(8);
    for (const a of JITO_TIP_ACCOUNTS_FALLBACK) {
      expect(() => new PublicKey(a)).not.toThrow();
    }
  });

  it("picks a tip account from the provided list", () => {
    const pk = pickRandomTipAccount(JITO_TIP_ACCOUNTS_FALLBACK);
    expect(JITO_TIP_ACCOUNTS_FALLBACK).toContain(pk.toBase58());
  });
});

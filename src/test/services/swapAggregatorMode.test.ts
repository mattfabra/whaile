import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SWAP_AGGREGATOR_MODE,
  isBestOfSwapEnabled,
  readSwapAggregatorMode,
} from "@/services/solana/swapAggregatorMode";

afterEach(() => {
  try {
    localStorage.removeItem("whaile.swapAggregator.mode");
  } catch {
    /* ignore */
  }
});

describe("swapAggregatorMode", () => {
  it("defaults to the ship-time constant", () => {
    expect(readSwapAggregatorMode()).toBe(DEFAULT_SWAP_AGGREGATOR_MODE);
    expect(DEFAULT_SWAP_AGGREGATOR_MODE).toBe("best_of");
  });

  it("allows localStorage override back to jupiter-only", () => {
    localStorage.setItem("whaile.swapAggregator.mode", "jupiter");
    expect(readSwapAggregatorMode()).toBe("jupiter");
    expect(isBestOfSwapEnabled()).toBe(false);
  });

  it("allows restoring best_of via localStorage", () => {
    localStorage.setItem("whaile.swapAggregator.mode", "best_of");
    expect(isBestOfSwapEnabled()).toBe(true);
  });
});

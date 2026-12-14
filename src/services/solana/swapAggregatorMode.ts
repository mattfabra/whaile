/**
 * Swap aggregator mode — easy rollback to Jupiter-only.
 *
 * Default for this experiment: best_of (Jupiter ∥ Titan, pick higher net out).
 * Flip back to Jupiter-only by either:
 *   1) set DEFAULT_SWAP_AGGREGATOR_MODE = 'jupiter' and ship, or
 *   2) in the browser console: localStorage.setItem('whaile.swapAggregator.mode','jupiter'); location.reload()
 * Restore best_of: localStorage.setItem('whaile.swapAggregator.mode','best_of'); location.reload()
 * Clear override: localStorage.removeItem('whaile.swapAggregator.mode'); location.reload()
 */

export type SwapAggregatorMode = "jupiter" | "best_of";

/** Ship-time default. Change this single constant to roll back without localStorage. */
export const DEFAULT_SWAP_AGGREGATOR_MODE: SwapAggregatorMode = "best_of";

const STORAGE_KEY = "whaile.swapAggregator.mode";

export function readSwapAggregatorMode(): SwapAggregatorMode {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === "jupiter" || raw === "best_of") return raw;
    } catch {
      /* private mode */
    }
  }
  return DEFAULT_SWAP_AGGREGATOR_MODE;
}

export function isBestOfSwapEnabled(): boolean {
  return readSwapAggregatorMode() === "best_of";
}

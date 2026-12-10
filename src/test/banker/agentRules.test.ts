import { describe, expect, it } from "vitest";
import {
  shouldAlertHoldingMove,
  evaluateBankerPortfolio,
  filterFreshBankerEvents,
  formatBankerMessage,
  holdingImpactBrl,
} from "@/lib/banker/agentRules";

describe("banker agentRules", () => {
  it("alerts only when pct and brl impact clear thresholds", () => {
    expect(shouldAlertHoldingMove(500, 10)).toBe(true); // ~R$45 de impacto
    expect(shouldAlertHoldingMove(5, 10)).toBe(false); // impacto BRL baixo
    expect(shouldAlertHoldingMove(1000, 2)).toBe(false); // % baixo
    expect(shouldAlertHoldingMove(1000, null)).toBe(false);
  });

  it("computes impact without inventing prices", () => {
    const impact = holdingImpactBrl(110, 10);
    expect(impact).toBeGreaterThan(9);
    expect(impact).toBeLessThan(11);
  });

  it("builds concentration + rebalance + idle from snapshot", () => {
    const events = evaluateBankerPortfolio({
      totalBrl: 1000,
      usdcBrl: 80,
      lendingApyPct: 8,
      lendingToken: "USDC",
      holdings: [
        { symbol: "SOL", valueBrl: 750, change24hPct: -6 },
        { symbol: "USDC", valueBrl: 80, change24hPct: 0 },
        { symbol: "BONK", valueBrl: 170, change24hPct: 1 },
      ],
    });
    const types = events.map((e) => e.type);
    expect(types).toContain("holding_move");
    expect(types).toContain("concentration_risk");
    expect(types).toContain("idle_cash");
    expect(types).toContain("rebalance_proposal");
  });

  it("dedupes by key", () => {
    const events = evaluateBankerPortfolio({
      totalBrl: 1000,
      usdcBrl: 0,
      holdings: [{ symbol: "SOL", valueBrl: 1000, change24hPct: -8 }],
    });
    const fresh = filterFreshBankerEvents(events, ["holding_move:SOL"]);
    expect(fresh.every((e) => e.dedupeKey !== "holding_move:SOL")).toBe(true);
  });

  it("formats message with CoinGecko attribution", () => {
    const [ev] = evaluateBankerPortfolio({
      totalBrl: 500,
      usdcBrl: 0,
      holdings: [{ symbol: "SOL", valueBrl: 500, change24hPct: -10 }],
    });
    expect(formatBankerMessage(ev)).toMatch(/CoinGecko/);
    expect(formatBankerMessage(ev)).toMatch(/whaile/);
  });
});

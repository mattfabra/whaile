import { describe, expect, it } from "vitest";
import {
  bankerContextFromEvent,
  disambiguationPrompt,
  recentNewsBankerAlerts,
  refersToBankerAlert,
  resolveBankerAlertByMention,
} from "@/lib/banker/bankerContext";
import type { BankerEvent } from "@/lib/banker/agentRules";

describe("bankerContext", () => {
  it("detects alert anaphora in PT and EN", () => {
    expect(refersToBankerAlert("quero entender melhor sobre essa notícia e como me afeta")).toBe(true);
    expect(refersToBankerAlert("how does this affect me?")).toBe(true);
    expect(refersToBankerAlert("como está a Nvidia?")).toBe(false);
  });

  it("maps event payload into bankerContext", () => {
    const ev: BankerEvent & { id: string; createdAt: string } = {
      id: "banker-1",
      type: "related_news",
      severity: "info",
      dedupeKey: "related_news:NVDAX",
      title: "t",
      body: "b",
      createdAt: new Date().toISOString(),
      payload: {
        symbol: "NVDAX",
        newsTitle: "Lawmakers Rebuke Jensen Huang",
        newsUrl: "https://example.com/n",
        newsSource: "Decrypt",
        valueBrl: 577.13,
        weightPct: 23,
        change24hPct: -1.8,
      },
    };
    const ctx = bankerContextFromEvent(ev);
    expect(ctx.symbol).toBe("NVDAX");
    expect(ctx.headline).toMatch(/Jensen/);
    expect(ctx.url).toMatch(/^https:/);
  });

  it("resolves nvidia among BTC+NVDAX alerts", () => {
    const now = new Date().toISOString();
    const alerts = [
      {
        alertId: "a1",
        type: "related_news" as const,
        symbol: "BTC",
        headline: "Bitcoin ETFs snap streak",
        createdAt: now,
      },
      {
        alertId: "a2",
        type: "related_news" as const,
        symbol: "NVDAX",
        headline: "Lawmakers Rebuke Jensen Huang",
        createdAt: now,
      },
    ];
    expect(resolveBankerAlertByMention("nvidia", alerts)?.symbol).toBe("NVDAX");
    expect(resolveBankerAlertByMention("e o bitcoin?", alerts)?.symbol).toBe("BTC");
    expect(disambiguationPrompt(alerts, "pt")).toMatch(/NVDAX/);
    expect(recentNewsBankerAlerts(alerts).length).toBe(2);
  });
});

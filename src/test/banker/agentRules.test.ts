import { describe, expect, it } from "vitest";
import {
  shouldAlertHoldingMove,
  evaluateBankerPortfolio,
  filterFreshBankerEvents,
  formatBankerMessage,
  holdingImpactBrl,
  buildWhyMovedEvent,
  buildRelatedNewsEvent,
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
    expect(types).toContain("lending_opportunity"); // idle + APY → oportunidade de lending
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

  it("formats message with CoinGecko attribution and new mold", () => {
    const events = evaluateBankerPortfolio({
      totalBrl: 500,
      usdcBrl: 0,
      holdings: [{ symbol: "SOL", valueBrl: 500, change24hPct: -10 }],
    });
    const move = events.find((e) => e.type === "holding_move")!;
    const text = formatBankerMessage(move);
    expect(text).toMatch(/CoinGecko/);
    expect(text).toMatch(/ficar na posição/);
    expect(text).not.toMatch(/whaile ·/);
    expect(text).not.toMatch(/🐳/);
  });

  it("builds why_moved only with real https news", () => {
    const h = { symbol: "SOL", valueBrl: 500, change24hPct: -10 };
    expect(buildWhyMovedEvent(h, { title: "X", source: "Y", url: "http://insecure.example" })).toBeNull();
    const why = buildWhyMovedEvent(h, {
      title: "Solana cai após atraso regulatório nos EUA",
      source: "Reuters",
      url: "https://example.com/sol",
    });
    expect(why?.type).toBe("why_moved");
    expect(why?.payload?.newsSource).toMatch(/Reuters/);
    expect(formatBankerMessage(why!)).toMatch(/Reuters/);
    expect(formatBankerMessage(why!)).toMatch(/Por quê:/);
  });

  it("omits why line when headline is weak", () => {
    const h = { symbol: "SOL", valueBrl: 500, change24hPct: -10 };
    const why = buildWhyMovedEvent(h, {
      title: "SOL",
      source: "Feed",
      url: "https://example.com/x",
    });
    expect(why?.payload?.headlineClear).toBe(false);
    expect(formatBankerMessage(why!)).not.toMatch(/Por quê:/);
  });

  it("builds related_news for meaningful holdings only", () => {
    const article = {
      title: "Bitcoin sobe após entrada em ETFs nos Estados Unidos",
      source: "Folha",
      url: "https://example.com/btc",
    };
    expect(buildRelatedNewsEvent({ symbol: "BTC", valueBrl: 10 }, article, 1000)).toBeNull();
    const news = buildRelatedNewsEvent(
      { symbol: "BTC", valueBrl: 200, change24hPct: 1.2 },
      article,
      1000,
    );
    expect(news?.type).toBe("related_news");
    const text = formatBankerMessage(news!);
    expect(text).toMatch(/Notícia sobre o seu BTC/);
    expect(text).toMatch(/Na sua carteira: R\$ 200,00 em BTC \(20% do patrimônio\)/);
    expect(text).toMatch(/Últimas 24h: \+1\.2%/);
    expect(text).toMatch(/whaile IA/);
    expect(text).not.toMatch(/pedir rebalance|ficar na posição/);
    expect(text).not.toMatch(/Em palavras simples|só mudam na tela|parte importante/);
    // Value line once
    expect(text.match(/Na sua carteira:/g)?.length).toBe(1);
  });
});

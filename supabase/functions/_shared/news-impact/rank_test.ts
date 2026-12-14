import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { rankHeadlinesForHoldings, scoreHeadlineForSymbol } from "./rank.ts";

const now = () => new Date().toISOString();

Deno.test("scores symbol + regulation theme above weak noise", () => {
  const hit = scoreHeadlineForSymbol(
    {
      title: "SEC delays Solana ETF decision amid market volatility",
      publishedAt: now(),
      source: "CoinDesk",
    },
    "SOL",
  );
  const miss = scoreHeadlineForSymbol(
    {
      title: "Local sports team wins championship overnight",
      publishedAt: now(),
      source: "Blog",
    },
    "SOL",
  );
  assertEquals(hit.cited, true);
  assertEquals(hit.score > miss.score, true);
  assertEquals(hit.score >= 2.5, true);
  assertEquals(miss.cited, false);
  assertEquals(miss.score, 0);
});

Deno.test("theme + freshness alone do not cite NVDAX (stablecoin inquiry)", () => {
  const r = scoreHeadlineForSymbol(
    {
      title: "UK launches inquiry into stablecoins, digital pound and tokenization",
      publishedAt: now(),
      source: "CoinDesk",
    },
    "NVDAX",
  );
  assertEquals(r.cited, false);
  assertEquals(r.score, 0);
});

Deno.test("Bitcoin ETF headline cites BTC not HYPE", () => {
  const articles = [
    {
      title: "Bitcoin ETFs snap six-week outflow streak as inflows return",
      url: "https://example.com/btc-etf",
      source: "CoinDesk",
      publishedAt: now(),
    },
  ];
  const forHype = rankHeadlinesForHoldings(articles, ["HYPE"], 5);
  assertEquals(forHype.length, 0);

  const forBtc = rankHeadlinesForHoldings(articles, ["BTC", "HYPE"], 5);
  assertEquals(forBtc.length, 1);
  assertEquals(forBtc[0].matchedSymbol, "BTC");
});

Deno.test("Nvidia earnings cites NVDAX", () => {
  const ranked = rankHeadlinesForHoldings(
    [
      {
        title: "Nvidia beats earnings expectations as AI demand holds",
        url: "https://example.com/nvda",
        source: "Reuters",
        publishedAt: now(),
      },
    ],
    ["NVDAX", "HYPE"],
    5,
  );
  assertEquals(ranked.length, 1);
  assertEquals(ranked[0].matchedSymbol, "NVDAX");
});

Deno.test("headline with no asset citation yields no alerts", () => {
  const ranked = rankHeadlinesForHoldings(
    [
      {
        title: "Global markets mixed as traders await central bank speakers",
        url: "https://example.com/macro",
        source: "Reuters",
        publishedAt: now(),
      },
    ],
    ["BTC", "SOL", "NVDAX", "HYPE"],
    5,
  );
  assertEquals(ranked.length, 0);
});

Deno.test("ranks and dedupes https headlines for holdings", () => {
  const publishedAt = now();
  const ranked = rankHeadlinesForHoldings(
    [
      {
        title: "Bitcoin ETF inflows hit weekly high",
        url: "https://example.com/btc-1",
        source: "CoinDesk",
        publishedAt,
      },
      {
        title: "Bitcoin ETF inflows hit weekly high",
        url: "https://example.com/btc-1",
        source: "CoinDesk",
        publishedAt,
      },
      {
        title: "Unrelated cooking tips for summer",
        url: "https://example.com/food",
        source: "Blog",
        publishedAt,
      },
    ],
    ["BTC"],
    5,
  );
  assertEquals(ranked.length, 1);
  assertEquals(ranked[0].url, "https://example.com/btc-1");
  assertEquals(ranked[0].matchedSymbol, "BTC");
});

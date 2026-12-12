import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { rankHeadlinesForHoldings, scoreHeadlineForSymbol } from "./rank.ts";

Deno.test("scores symbol + regulation theme above weak noise", () => {
  const hit = scoreHeadlineForSymbol(
    {
      title: "SEC delays Solana ETF decision amid market volatility",
      publishedAt: new Date().toISOString(),
      source: "CoinDesk",
    },
    "SOL",
  );
  const miss = scoreHeadlineForSymbol(
    {
      title: "Local sports team wins championship overnight",
      publishedAt: new Date().toISOString(),
      source: "Blog",
    },
    "SOL",
  );
  assertEquals(hit.score > miss.score, true);
  assertEquals(hit.score >= 2.5, true);
});

Deno.test("ranks and dedupes https headlines for holdings", () => {
  const now = new Date().toISOString();
  const ranked = rankHeadlinesForHoldings(
    [
      {
        title: "Bitcoin ETF inflows hit weekly high",
        url: "https://example.com/btc-1",
        source: "CoinDesk",
        publishedAt: now,
      },
      {
        title: "Bitcoin ETF inflows hit weekly high",
        url: "https://example.com/btc-1",
        source: "CoinDesk",
        publishedAt: now,
      },
      {
        title: "Unrelated cooking tips for summer",
        url: "https://example.com/food",
        source: "Blog",
        publishedAt: now,
      },
    ],
    ["BTC"],
    5,
  );
  assertEquals(ranked.length, 1);
  assertEquals(ranked[0].url, "https://example.com/btc-1");
});

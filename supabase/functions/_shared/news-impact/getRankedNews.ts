import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { readNewsCache, writeNewsCache } from "./cache.ts";
import { fetchCoinGeckoNews, fetchRssPool, fetchTavilyNews, type RawNewsArticle } from "./fetchers.ts";
import { rankHeadlinesForHoldings } from "./rank.ts";
import type { NewsLang, RankedHeadline } from "./types.ts";

function cacheKeyFor(symbols: string[], lang: NewsLang): string {
  const sym = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))].sort().join(",");
  // v2: requires asset citation + matchedSymbol (do not reuse v1 theme-only rows).
  return `ranked:v2:${lang}:${sym || "none"}`;
}

export async function getRankedNews(opts: {
  symbols: string[];
  lang?: NewsLang;
  limit?: number;
  supabase?: SupabaseClient | null;
  ttlMinutes?: number;
  allowTavily?: boolean;
}): Promise<RankedHeadline[]> {
  const symbols = [...new Set((opts.symbols || []).map((s) => s.trim().toUpperCase()).filter(Boolean))];
  const lang = opts.lang || "pt";
  const limit = opts.limit ?? 8;
  const ttl = opts.ttlMinutes ?? 20;
  const supabase = opts.supabase ?? null;

  if (!symbols.length) return [];

  const key = cacheKeyFor(symbols, lang);
  const cached = await readNewsCache(supabase, key);
  if (cached?.length) return cached.slice(0, limit);

  const [rss, cg] = await Promise.all([
    fetchRssPool(18),
    fetchCoinGeckoNews(symbols, { lang, type: "news" }),
  ]);
  let pool: RawNewsArticle[] = [...rss, ...cg];

  if ((opts.allowTavily ?? true) && pool.length < 6) {
    const q = symbols.slice(0, 4).join(" OR ");
    const extra = await fetchTavilyNews(`${q} crypto news`, lang);
    pool = [...pool, ...extra];
  }

  const ranked = rankHeadlinesForHoldings(pool, symbols, Math.max(limit, 12));
  await writeNewsCache(supabase, key, ranked, ttl, "rss+cg+tavily");
  return ranked.slice(0, limit);
}

export async function getRankedNewsForHolding(opts: {
  symbol: string;
  lang?: NewsLang;
  limit?: number;
  supabase?: SupabaseClient | null;
}): Promise<RankedHeadline[]> {
  const symbol = opts.symbol.trim().toUpperCase();
  const ranked = await getRankedNews({
    symbols: [symbol],
    lang: opts.lang,
    limit: opts.limit ?? 5,
    supabase: opts.supabase,
  });
  // Never attribute a headline to a holding it did not cite.
  return ranked.filter((h) => (h.matchedSymbol || "").toUpperCase() === symbol);
}

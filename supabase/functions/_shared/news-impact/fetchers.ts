import { XMLParser } from "https://esm.sh/fast-xml-parser@4.3.2";
import { coinGeckoFetch } from "../coingeckoPro.ts";
import { coingeckoIdForSymbol } from "./catalog.ts";

export type RawNewsArticle = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet?: string;
  provider: string;
  relatedCoinIds?: string[];
};

const FEEDS: Array<{ id: string; url: string; source: string }> = [
  { id: "coindesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" },
  { id: "theblock", url: "https://www.theblock.co/rss.xml", source: "The Block" },
  { id: "decrypt", url: "https://decrypt.co/feed", source: "Decrypt" },
  { id: "cointelegraph", url: "https://cointelegraph.com/rss", source: "Cointelegraph" },
];

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

function asArray<T>(v: T | T[] | undefined | null): T[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

function pickLink(item: Record<string, unknown>): string {
  const link = item.link;
  if (typeof link === "string") return link.trim();
  if (link && typeof link === "object") {
    const obj = link as Record<string, unknown>;
    if (typeof obj["@_href"] === "string") return String(obj["@_href"]).trim();
    if (typeof obj["#text"] === "string") return String(obj["#text"]).trim();
  }
  if (typeof item.id === "string" && String(item.id).startsWith("http")) return String(item.id).trim();
  if (typeof item.guid === "string" && String(item.guid).startsWith("http")) return String(item.guid).trim();
  return "";
}

function pickDate(item: Record<string, unknown>): string {
  const raw =
    item.pubDate ||
    item.published ||
    item.updated ||
    item["dc:date"] ||
    "";
  const d = new Date(String(raw));
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function parseFeedXml(xml: string, source: string, provider: string): RawNewsArticle[] {
  const parsed = xmlParser.parse(xml);
  const channelItems = parsed?.rss?.channel?.item;
  const atomEntries = parsed?.feed?.entry;
  const items = asArray(channelItems || atomEntries) as Record<string, unknown>[];
  const out: RawNewsArticle[] = [];
  for (const item of items) {
    const title = stripHtml(String(item.title || item["media:title"] || "")).trim();
    const url = pickLink(item);
    if (!title || !url.startsWith("https://")) continue;
    const desc = stripHtml(String(item.description || item.summary || item.content || ""));
    out.push({
      id: url,
      title,
      url,
      source,
      publishedAt: pickDate(item),
      snippet: desc.slice(0, 280) || undefined,
      provider,
    });
  }
  return out;
}

async function fetchOneFeed(feed: { id: string; url: string; source: string }): Promise<RawNewsArticle[]> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8_000);
    const res = await fetch(feed.url, {
      signal: ctrl.signal,
      headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*" },
    });
    clearTimeout(t);
    if (!res.ok) {
      console.warn("[news-fetch] feed", feed.id, res.status);
      return [];
    }
    const xml = await res.text();
    return parseFeedXml(xml, feed.source, `rss:${feed.id}`);
  } catch (e) {
    console.warn("[news-fetch] feed fail", feed.id, e);
    return [];
  }
}

export async function fetchRssPool(maxPerFeed = 20): Promise<RawNewsArticle[]> {
  const batches = await Promise.all(FEEDS.map((f) => fetchOneFeed(f)));
  const merged: RawNewsArticle[] = [];
  const seen = new Set<string>();
  for (const batch of batches) {
    for (const a of batch.slice(0, maxPerFeed)) {
      const key = a.url.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(a);
    }
  }
  return merged;
}

type CgNewsRow = {
  title?: string;
  url?: string;
  author?: string;
  posted_at?: string;
  type?: string;
  source_name?: string;
  related_coin_ids?: string[];
};

/** CoinGecko `/news` — uses coin_id (singular), posted_at, source_name, related_coin_ids. */
export async function fetchCoinGeckoNews(
  symbols: string[],
  opts?: { lang?: "pt" | "en"; type?: "news" | "guides" | "all" },
): Promise<RawNewsArticle[]> {
  const ids = [...new Set(symbols.map(coingeckoIdForSymbol).filter(Boolean))] as string[];
  if (!ids.length) return [];
  const lang = opts?.lang === "en" ? "en" : "pt";
  const type = opts?.type || "news";
  const out: RawNewsArticle[] = [];
  const seen = new Set<string>();

  // Doc: coin_id (singular). Fetch per coin to keep related_coin_ids reliable.
  for (const coinId of ids.slice(0, 6)) {
    try {
      const qs = new URLSearchParams({
        coin_id: coinId,
        page: "1",
        per_page: "10",
        language: lang,
        type,
      });
      const res = await coinGeckoFetch(`/news?${qs.toString()}`);
      if (res.status === 404 || res.status === 401) continue;
      if (!res.ok) {
        console.warn("[news-fetch] coingecko news", coinId, res.status);
        continue;
      }
      const json = await res.json();
      const data: CgNewsRow[] = Array.isArray(json) ? json : json?.data || json?.news || [];
      for (const row of data) {
        const title = String(row.title || "").trim();
        const url = String(row.url || "").trim();
        if (!title || !url.startsWith("https://")) continue;
        if (seen.has(url.toLowerCase())) continue;
        const related = Array.isArray(row.related_coin_ids)
          ? row.related_coin_ids.map((x) => String(x).toLowerCase())
          : [];
        // Keep only articles that cite this coin when related_coin_ids is present.
        if (related.length && !related.includes(coinId.toLowerCase())) continue;
        const posted = row.posted_at ? new Date(row.posted_at) : null;
        if (!posted || !Number.isFinite(posted.getTime())) continue;
        seen.add(url.toLowerCase());
        out.push({
          id: url,
          title,
          url,
          source: String(row.source_name || "CoinGecko").trim() || "CoinGecko",
          publishedAt: posted.toISOString(),
          provider: "coingecko",
          relatedCoinIds: related,
        });
      }
    } catch (e) {
      console.warn("[news-fetch] coingecko news fail", coinId, e);
    }
  }

  return out.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function fetchTavilyNews(query: string, lang: "pt" | "en"): Promise<RawNewsArticle[]> {
  const key = (Deno.env.get("TAVILY_API_KEY") || "").trim();
  if (!key || !query.trim()) return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        query: query.slice(0, 200),
        search_depth: "basic",
        include_answer: false,
        max_results: 5,
        topic: "news",
        days: 3,
      }),
    });
    if (!res.ok) return [];
    const json = await res.json();
    const results = Array.isArray(json?.results) ? json.results : [];
    return results
      .map((r: { title?: string; url?: string; content?: string; published_date?: string }) => {
        const title = String(r.title || "").trim();
        const url = String(r.url || "").trim();
        if (!title || !url.startsWith("https://")) return null;
        return {
          id: url,
          title,
          url,
          source: "Tavily",
          publishedAt: r.published_date
            ? new Date(r.published_date).toISOString()
            : new Date().toISOString(),
          snippet: String(r.content || "").slice(0, 280) || undefined,
          provider: `tavily:${lang}`,
        } as RawNewsArticle;
      })
      .filter(Boolean) as RawNewsArticle[];
  } catch (e) {
    console.warn("[news-fetch] tavily fail", e);
    return [];
  }
}

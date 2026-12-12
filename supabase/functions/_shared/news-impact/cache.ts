import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import type { RankedHeadline } from "./types.ts";

type CacheRow = {
  articles: RankedHeadline[];
  fetched_at: string;
  expires_at: string;
};

const mem = new Map<string, CacheRow>();

export async function readNewsCache(
  supabase: SupabaseClient | null,
  cacheKey: string,
): Promise<RankedHeadline[] | null> {
  const now = Date.now();
  const local = mem.get(cacheKey);
  if (local && Date.parse(local.expires_at) > now) {
    return local.articles;
  }

  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("news_cache")
      .select("articles, fetched_at, expires_at")
      .eq("cache_key", cacheKey)
      .maybeSingle();
    if (error || !data) return null;
    if (Date.parse(data.expires_at) <= now) return null;
    const articles = (data.articles || []) as RankedHeadline[];
    mem.set(cacheKey, {
      articles,
      fetched_at: data.fetched_at,
      expires_at: data.expires_at,
    });
    return articles;
  } catch (e) {
    console.warn("[news-cache] read failed", e);
    return null;
  }
}

export async function writeNewsCache(
  supabase: SupabaseClient | null,
  cacheKey: string,
  articles: RankedHeadline[],
  ttlMinutes: number,
  source: string,
): Promise<void> {
  const fetchedAt = new Date();
  const expiresAt = new Date(fetchedAt.getTime() + ttlMinutes * 60_000);
  const row: CacheRow = {
    articles,
    fetched_at: fetchedAt.toISOString(),
    expires_at: expiresAt.toISOString(),
  };
  mem.set(cacheKey, row);

  if (!supabase) return;
  try {
    await supabase.from("news_cache").upsert(
      {
        cache_key: cacheKey,
        articles,
        fetched_at: row.fetched_at,
        expires_at: row.expires_at,
        source,
      },
      { onConflict: "cache_key" },
    );
  } catch (e) {
    console.warn("[news-cache] write failed", e);
  }
}

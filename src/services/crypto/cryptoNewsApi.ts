export interface NewsArticle {
  id: string;
  title: string;
  body: string;
  url: string;
  imageurl: string;
  source: string;
  published_on: number;
  categories: string[];
  source_info?: {
    name: string;
    lang: string;
  };
}

export interface ProcessedNewsArticle {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  source: string;
  date: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  url: string;
}

// Cache for news data
interface CacheItem {
  data: ProcessedNewsArticle[];
  timestamp: number;
}

const newsCache = new Map<string, CacheItem>();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

export const isRealNewsArticle = (article: unknown): article is ProcessedNewsArticle => {
  if (!article || typeof article !== 'object') return false;
  const a = article as Partial<ProcessedNewsArticle>;
  if (typeof a.title !== 'string' || !a.title.trim() || typeof a.source !== 'string' || !a.source.trim() || typeof a.date !== 'string' || !Number.isFinite(Date.parse(a.date)) || typeof a.url !== 'string') return false;
  try { return new URL(a.url).protocol === 'https:'; } catch { return false; }
};

const inFlight = new Map<string, Promise<ProcessedNewsArticle[]>>();
/** `lang` selects Google News locale so headlines match the app language. */
export const fetchCryptoNews = (symbol: string, lang: 'pt' | 'en' = 'pt'): Promise<ProcessedNewsArticle[]> => {
  const sym = symbol.trim().toUpperCase();
  const locale = lang === 'en' ? 'en' : 'pt';
  const key = `${sym}:${locale}`;
  const cached = newsCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) return Promise.resolve(cached.data);
  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = (async (): Promise<ProcessedNewsArticle[]> => {
    try {
      const base = import.meta.env.VITE_SUPABASE_URL || 'https://ugbpfywxmeiiouwjoowz.supabase.co';
      const anon = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
      const response = await fetch(
        `${base}/functions/v1/market-news?symbol=${encodeURIComponent(sym)}&lang=${locale}`,
        { signal: AbortSignal.timeout(16000), headers: { apikey: anon, Authorization: `Bearer ${anon}` } },
      );
      if (!response.ok) return [];
      const data = await response.json();
      const articles = Array.isArray(data.articles) ? data.articles.filter(isRealNewsArticle).slice(0, 8) : [];
      if (articles.length) newsCache.set(key, { data: articles, timestamp: Date.now() });
      return articles;
    } catch { return []; }
  })().finally(() => inFlight.delete(key));
  inFlight.set(key, request);
  return request;
};

export const clearNewsCache = () => { newsCache.clear(); };

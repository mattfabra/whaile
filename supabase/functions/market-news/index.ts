import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { parseNewsFeed } from './feed.ts';
import { getRankedNews, newsSearchTerms } from '../_shared/news-impact/index.ts';

// Public, read-only news. No wallet, user data or financial execution access.
const cache = new Map<string, { at: number; articles: ReturnType<typeof parseNewsFeed> }>();
const pending = new Map<string, Promise<ReturnType<typeof parseNewsFeed>>>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store' } });

type NewsLang = 'pt' | 'en';

function feedLocale(lang: NewsLang) {
  return lang === 'en'
    ? { hl: 'en-US', gl: 'US', ceid: 'US:en' }
    : { hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-419' };
}

async function readGoogleFeed(query: string, lang: NewsLang) {
  const loc = feedLocale(lang);
  const url =
    `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' when:7d')}` +
    `&hl=${loc.hl}&gl=${loc.gl}&ceid=${encodeURIComponent(loc.ceid)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error('News provider unavailable');
  return parseNewsFeed(await response.text());
}

function queryForSymbol(key: string, lang: NewsLang): string {
  const terms = newsSearchTerms(key);
  const primary = terms[0] || key.toLowerCase();
  if (lang === 'en') {
    return key.endsWith('X') ? `${key.slice(0, -1)} stock` : `${primary} cryptocurrency`;
  }
  return key.endsWith('X') ? `${key.slice(0, -1)} ações` : `${primary} criptomoeda`;
}

function serviceClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

type Article = ReturnType<typeof parseNewsFeed>[number];

function rankedToArticles(
  ranked: Array<{ id: string; title: string; url: string; source: string; publishedAt: string; snippet?: string }>,
): Article[] {
  return ranked.map((r) => ({
    id: r.id || r.url,
    title: r.title,
    summary: r.snippet || '',
    imageUrl: '',
    source: r.source,
    date: r.publishedAt,
    sentiment: 'neutral' as const,
    url: r.url,
  }));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return json({ error: 'Método não permitido' }, 405);
  const url = new URL(req.url);
  const symbol = (url.searchParams.get('symbol') || '').trim();
  const langParam = (url.searchParams.get('lang') || 'pt').toLowerCase();
  const lang: NewsLang = langParam === 'en' || langParam.startsWith('en') ? 'en' : 'pt';
  if (!/^[a-zA-Z0-9.]{2,12}$/.test(symbol)) return json({ error: 'Ativo inválido' }, 400);
  const key = `${symbol.toUpperCase()}:${lang}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < 600_000) return json({ articles: cached.articles });
  try {
    let request = pending.get(key);
    if (!request) {
      request = (async () => {
        const sym = symbol.toUpperCase();
        // Prefer shared ranked pool (RSS + CoinGecko News + optional Tavily).
        let articles: Article[] = [];
        try {
          const ranked = await getRankedNews({
            symbols: [sym],
            lang,
            limit: 8,
            supabase: serviceClient(),
            ttlMinutes: 20,
          });
          articles = rankedToArticles(ranked);
        } catch (e) {
          console.warn('[market-news] ranked fail', e);
        }

        // Fallback: Google News RSS (locale-aware) when ranked pool is empty.
        if (!articles.length) {
          const query = queryForSymbol(sym, lang);
          const relevant = await readGoogleFeed(query, lang);
          const fallback = lang === 'en' ? 'cryptocurrency market' : 'criptomoedas mercado';
          articles = relevant.length ? relevant : await readGoogleFeed(fallback, lang);
        }

        if (articles.length) {
          if (cache.size >= 100) cache.delete(cache.keys().next().value ?? '');
          cache.set(key, { at: Date.now(), articles });
        }
        return articles;
      })().finally(() => pending.delete(key));
      pending.set(key, request);
    }
    return json({ articles: await request });
  } catch {
    return json({ articles: [], error: 'Notícias temporariamente indisponíveis' }, 503);
  }
});

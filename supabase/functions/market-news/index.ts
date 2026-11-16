import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { parseNewsFeed } from './feed.ts';

// Public, read-only news. No wallet, user data or financial execution access.
const cache = new Map<string, { at: number; articles: ReturnType<typeof parseNewsFeed> }>();
const pending = new Map<string, Promise<ReturnType<typeof parseNewsFeed>>>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store' } });

async function readFeed(query: string) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' when:7d')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error('News provider unavailable');
  return parseNewsFeed(await response.text());
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return json({ error: 'Método não permitido' }, 405);
  const symbol = (new URL(req.url).searchParams.get('symbol') || '').trim();
  if (!/^[a-zA-Z0-9.]{2,12}$/.test(symbol)) return json({ error: 'Ativo inválido' }, 400);
  const key = symbol.toUpperCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < 600_000) return json({ articles: cached.articles });
  try {
    let request = pending.get(key);
    if (!request) {
      request = (async () => {
        const names: Record<string, string> = { ZEC: 'Zcash', HYPE: 'Hyperliquid', BTC: 'Bitcoin', SOL: 'Solana', ETH: 'Ethereum', XRP: 'XRP Ripple', XMR: 'Monero' };
        const query = names[key] ?? (key.endsWith('X') ? `${key.slice(0, -1)} ações` : `${key} criptomoeda`);
        const relevant = await readFeed(query);
        const articles = relevant.length ? relevant : await readFeed('criptomoedas mercado');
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
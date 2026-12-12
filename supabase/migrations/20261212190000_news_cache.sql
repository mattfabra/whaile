-- Shared news cache for market-news + banker-proactive (service role only).
CREATE TABLE IF NOT EXISTS public.news_cache (
  cache_key text PRIMARY KEY,
  articles jsonb NOT NULL DEFAULT '[]'::jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  source text
);

CREATE INDEX IF NOT EXISTS idx_news_cache_expires_at
  ON public.news_cache (expires_at);

ALTER TABLE public.news_cache ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.news_cache FROM PUBLIC;
REVOKE ALL ON TABLE public.news_cache FROM anon, authenticated;
GRANT ALL ON TABLE public.news_cache TO service_role;

COMMENT ON TABLE public.news_cache IS
  'TTL cache of ranked/raw news articles for portfolio impact (no user PII).';

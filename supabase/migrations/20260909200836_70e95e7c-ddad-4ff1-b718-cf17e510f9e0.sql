CREATE TABLE public.market_news_alerts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  news_key text NOT NULL UNIQUE,
  token_symbol text NOT NULL,
  title text NOT NULL,
  url text,
  source text,
  sent_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT ALL ON public.market_news_alerts TO service_role;
ALTER TABLE public.market_news_alerts ENABLE ROW LEVEL SECURITY;
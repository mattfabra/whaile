
-- 1. telegram_connections
CREATE TABLE public.telegram_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  telegram_chat_id BIGINT NOT NULL UNIQUE,
  telegram_username TEXT,
  telegram_first_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.telegram_connections TO authenticated;
GRANT ALL ON public.telegram_connections TO service_role;

ALTER TABLE public.telegram_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own telegram connection"
  ON public.telegram_connections FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users delete own telegram connection"
  ON public.telegram_connections FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users update own telegram connection"
  ON public.telegram_connections FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Service role manages telegram connections"
  ON public.telegram_connections FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE TRIGGER update_telegram_connections_updated_at
  BEFORE UPDATE ON public.telegram_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. telegram_pairing_codes
CREATE TABLE public.telegram_pairing_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL,
  consumed BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 minutes'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_telegram_pairing_codes_user ON public.telegram_pairing_codes(user_id);
CREATE INDEX idx_telegram_pairing_codes_code ON public.telegram_pairing_codes(code) WHERE consumed = false;

GRANT ALL ON public.telegram_pairing_codes TO service_role;

ALTER TABLE public.telegram_pairing_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages pairing codes"
  ON public.telegram_pairing_codes FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 3. alfred_preferences: telegram columns
ALTER TABLE public.alfred_preferences
  ADD COLUMN IF NOT EXISTS telegram_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS telegram_morning_call BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS telegram_weekly_report BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS telegram_daily_summary BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS telegram_price_alerts BOOLEAN NOT NULL DEFAULT true;

-- 4. conditional_orders: telegram_notified
ALTER TABLE public.conditional_orders
  ADD COLUMN IF NOT EXISTS telegram_notified BOOLEAN NOT NULL DEFAULT false;

-- 5. profiles: telegram_chat_id cache
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS telegram_chat_id BIGINT,
  ADD COLUMN IF NOT EXISTS telegram_username TEXT;

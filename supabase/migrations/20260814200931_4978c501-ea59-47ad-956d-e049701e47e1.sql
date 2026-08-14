ALTER TABLE public.conversation_sessions ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'web';
ALTER TABLE public.conversation_messages ADD COLUMN IF NOT EXISTS provider_message_id text;
CREATE UNIQUE INDEX IF NOT EXISTS conversation_messages_provider_message_id_key ON public.conversation_messages (provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS conversation_sessions_user_channel_idx ON public.conversation_sessions (user_id, channel, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.price_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token_symbol text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('above','below')),
  target_price numeric NOT NULL,
  currency text NOT NULL DEFAULT 'BRL',
  channel text NOT NULL DEFAULT 'whatsapp',
  status text NOT NULL DEFAULT 'active',
  triggered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.price_alerts TO authenticated;
GRANT ALL ON public.price_alerts TO service_role;

ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own price alerts" ON public.price_alerts;
CREATE POLICY "Users manage own price alerts" ON public.price_alerts
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS price_alerts_active_idx ON public.price_alerts (status, token_symbol);

DROP TRIGGER IF EXISTS update_price_alerts_updated_at ON public.price_alerts;
CREATE TRIGGER update_price_alerts_updated_at BEFORE UPDATE ON public.price_alerts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
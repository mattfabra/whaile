-- Log de envios proativos do private banker (WhatsApp / Z-API)
CREATE TABLE IF NOT EXISTS public.banker_proactive_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('daily', 'weekly')),
  topic text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  phone text,
  message_preview text
);

CREATE INDEX IF NOT EXISTS idx_banker_proactive_sends_user_sent
ON public.banker_proactive_sends (user_id, sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_banker_proactive_sends_kind_day
ON public.banker_proactive_sends (user_id, kind, sent_at DESC);

ALTER TABLE public.banker_proactive_sends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own banker proactive sends"
ON public.banker_proactive_sends
FOR SELECT
USING (auth.uid() = user_id);

COMMENT ON TABLE public.banker_proactive_sends IS
  'Envios proativos só após OK da Z-API; máx. 1 daily + 1 weekly por usuário.';

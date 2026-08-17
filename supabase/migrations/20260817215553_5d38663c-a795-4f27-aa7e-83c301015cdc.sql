CREATE TABLE IF NOT EXISTS public.ai_usage_daily (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  usage_date date not null default (now() at time zone 'utc')::date,
  chat_messages integer not null default 0,
  audio_seconds integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, usage_date)
);

GRANT SELECT ON public.ai_usage_daily TO authenticated;
GRANT ALL ON public.ai_usage_daily TO service_role;

ALTER TABLE public.ai_usage_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own AI usage"
  ON public.ai_usage_daily FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_ai_usage_daily_updated_at
  BEFORE UPDATE ON public.ai_usage_daily
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.bump_ai_usage(p_user_id uuid, p_messages integer DEFAULT 1, p_audio_seconds integer DEFAULT 0)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_total integer;
BEGIN
  INSERT INTO public.ai_usage_daily (user_id, chat_messages, audio_seconds)
  VALUES (p_user_id, greatest(p_messages, 0), greatest(p_audio_seconds, 0))
  ON CONFLICT (user_id, usage_date) DO UPDATE
    SET chat_messages = public.ai_usage_daily.chat_messages + greatest(p_messages, 0),
        audio_seconds = public.ai_usage_daily.audio_seconds + greatest(p_audio_seconds, 0),
        updated_at = now()
  RETURNING public.ai_usage_daily.chat_messages INTO v_total;
  RETURN v_total;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bump_ai_usage(uuid, integer, integer) FROM public;
REVOKE EXECUTE ON FUNCTION public.bump_ai_usage(uuid, integer, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.bump_ai_usage(uuid, integer, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.bump_ai_usage(uuid, integer, integer) TO service_role;
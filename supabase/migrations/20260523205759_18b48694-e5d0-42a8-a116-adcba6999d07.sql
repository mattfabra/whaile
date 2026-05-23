CREATE TABLE IF NOT EXISTS public.moonpay_webhook_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  moonpay_id TEXT,
  status TEXT,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.moonpay_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_moonpay_webhook_events_moonpay_id ON public.moonpay_webhook_events(moonpay_id);
CREATE INDEX IF NOT EXISTS idx_moonpay_webhook_events_created_at ON public.moonpay_webhook_events(created_at DESC);

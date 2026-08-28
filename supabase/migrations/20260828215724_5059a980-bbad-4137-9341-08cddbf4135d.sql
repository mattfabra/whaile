CREATE TABLE public.scheduled_investments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  wallet_address TEXT,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  product TEXT NOT NULL,
  label TEXT,
  amount_brl NUMERIC NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly',
  day_of_month INTEGER,
  day_of_week INTEGER,
  operation_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  next_run_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_run_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheduled_investments TO authenticated;
GRANT ALL ON public.scheduled_investments TO service_role;

ALTER TABLE public.scheduled_investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own scheduled investments"
ON public.scheduled_investments FOR ALL TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_scheduled_investments_due ON public.scheduled_investments (status, next_run_at);

CREATE TABLE public.market_alert_state (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  token_symbol TEXT NOT NULL UNIQUE,
  reference_price NUMERIC NOT NULL,
  reference_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_alert_at TIMESTAMP WITH TIME ZONE,
  last_alert_direction TEXT,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT ALL ON public.market_alert_state TO service_role;

ALTER TABLE public.market_alert_state ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.alfred_preferences
  ADD COLUMN IF NOT EXISTS market_alerts_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS market_alerts_threshold NUMERIC NOT NULL DEFAULT 5;

CREATE TRIGGER update_scheduled_investments_updated_at
BEFORE UPDATE ON public.scheduled_investments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create alfred_preferences table for Morning Call, Weekly Report and token interests
CREATE TABLE public.alfred_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  morning_call_enabled boolean NOT NULL DEFAULT false,
  morning_call_hour integer NOT NULL DEFAULT 8,
  morning_call_minute integer NOT NULL DEFAULT 0,
  weekly_report_enabled boolean NOT NULL DEFAULT false,
  weekly_report_day integer NOT NULL DEFAULT 0,
  tokens_of_interest text[] NOT NULL DEFAULT ARRAY['BTC', 'ETH', 'SOL']::text[],
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.alfred_preferences ENABLE ROW LEVEL SECURITY;

-- Users can view their own preferences
CREATE POLICY "Users can view own alfred preferences"
  ON public.alfred_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own preferences
CREATE POLICY "Users can insert own alfred preferences"
  ON public.alfred_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own preferences
CREATE POLICY "Users can update own alfred preferences"
  ON public.alfred_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role full access
CREATE POLICY "Service role manages alfred preferences"
  ON public.alfred_preferences FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Updated_at trigger
CREATE TRIGGER update_alfred_preferences_updated_at
  BEFORE UPDATE ON public.alfred_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

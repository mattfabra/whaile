CREATE TABLE public.alfred_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  wallet_address text NOT NULL,
  snapshot jsonb NOT NULL,
  source text NOT NULL DEFAULT 'web',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (wallet_address)
);

GRANT SELECT, INSERT, UPDATE ON public.alfred_snapshots TO authenticated;
GRANT ALL ON public.alfred_snapshots TO service_role;

ALTER TABLE public.alfred_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own alfred snapshot"
  ON public.alfred_snapshots FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own alfred snapshot"
  ON public.alfred_snapshots FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own alfred snapshot"
  ON public.alfred_snapshots FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_alfred_snapshots_updated_at
  BEFORE UPDATE ON public.alfred_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_alfred_snapshots_wallet_updated
  ON public.alfred_snapshots (wallet_address, updated_at DESC);
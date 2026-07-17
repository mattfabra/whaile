CREATE TABLE public.portfolio_value_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  wallet_address text NOT NULL,
  snapshot_date date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  total_value_usd numeric NOT NULL DEFAULT 0,
  total_value_brl numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, wallet_address, snapshot_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.portfolio_value_snapshots TO authenticated;
GRANT ALL ON public.portfolio_value_snapshots TO service_role;

ALTER TABLE public.portfolio_value_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own portfolio snapshots"
  ON public.portfolio_value_snapshots FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own portfolio snapshots"
  ON public.portfolio_value_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own portfolio snapshots"
  ON public.portfolio_value_snapshots FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_portfolio_value_snapshots_updated_at
  BEFORE UPDATE ON public.portfolio_value_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_portfolio_snapshots_user_wallet_date
  ON public.portfolio_value_snapshots (user_id, wallet_address, snapshot_date DESC);
CREATE TABLE public.farming_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  pool text NOT NULL,
  amount_token_a numeric NOT NULL DEFAULT 0,
  amount_token_b numeric NOT NULL DEFAULT 0,
  auto_compound boolean NOT NULL DEFAULT false,
  last_compound_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.farming_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert farming deposits"
  ON public.farming_deposits FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read farming deposits"
  ON public.farming_deposits FOR SELECT TO public
  USING (true);

CREATE POLICY "Anyone can update own farming deposits"
  ON public.farming_deposits FOR UPDATE TO public
  USING (wallet_address IS NOT NULL AND length(wallet_address) > 30)
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE INDEX idx_farming_deposits_wallet ON public.farming_deposits (wallet_address, pool);
CREATE TABLE public.rwa_investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  asset text NOT NULL DEFAULT 'USDY',
  amount_usdc numeric NOT NULL,
  amount_usdy numeric NOT NULL,
  tx_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rwa_investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert rwa investments"
  ON public.rwa_investments FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read rwa investments"
  ON public.rwa_investments FOR SELECT TO public
  USING (true);
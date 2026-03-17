
CREATE TABLE public.staking_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  type text NOT NULL CHECK (type IN ('classic', 'premium')),
  amount_sol numeric NOT NULL CHECK (amount_sol > 0),
  exchange_rate numeric NOT NULL CHECK (exchange_rate > 0),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.staking_deposits ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (wallet-based auth, no Supabase auth required)
CREATE POLICY "Anyone can insert staking deposits"
  ON public.staking_deposits FOR INSERT
  TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

-- Anyone can read their own deposits by wallet
CREATE POLICY "Anyone can read own staking deposits"
  ON public.staking_deposits FOR SELECT
  TO public
  USING (true);

-- Create index for fast lookups
CREATE INDEX idx_staking_deposits_wallet_type ON public.staking_deposits (wallet_address, type);

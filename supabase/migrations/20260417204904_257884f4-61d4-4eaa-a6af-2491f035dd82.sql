
-- Summary table for staking positions by wallet+type, allowing safe upserts
CREATE TABLE IF NOT EXISTS public.staking_positions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wallet_address text NOT NULL,
  type text NOT NULL,
  total_deposited_sol numeric NOT NULL DEFAULT 0,
  first_deposit_at timestamp with time zone NOT NULL DEFAULT now(),
  last_updated_at timestamp with time zone NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'manual',
  CONSTRAINT staking_positions_wallet_type_unique UNIQUE (wallet_address, type)
);

ALTER TABLE public.staking_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read staking positions"
  ON public.staking_positions FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert staking positions"
  ON public.staking_positions FOR INSERT
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can update staking positions"
  ON public.staking_positions FOR UPDATE
  USING (wallet_address IS NOT NULL AND length(wallet_address) > 30)
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE INDEX IF NOT EXISTS idx_staking_positions_wallet ON public.staking_positions(wallet_address);

CREATE TABLE public.borrow_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  collateral_token text NOT NULL,
  collateral_amount numeric NOT NULL DEFAULT 0,
  borrowed_token text NOT NULL,
  borrowed_amount numeric NOT NULL DEFAULT 0,
  interest_rate numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.borrow_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert borrow positions"
  ON public.borrow_positions FOR INSERT
  TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read borrow positions"
  ON public.borrow_positions FOR SELECT
  TO public
  USING (true);
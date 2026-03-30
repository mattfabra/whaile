
CREATE TABLE public.whaile_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  feature text NOT NULL,
  fee_amount numeric NOT NULL DEFAULT 0,
  fee_token text NOT NULL,
  fee_amount_brl numeric DEFAULT 0,
  tx_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.whaile_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert fees" ON public.whaile_fees FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read fees" ON public.whaile_fees FOR SELECT TO public
  USING (true);

ALTER TABLE public.rwa_investments ADD COLUMN IF NOT EXISTS amount_brl numeric;
ALTER TABLE public.staking_deposits ADD COLUMN IF NOT EXISTS amount_brl numeric;
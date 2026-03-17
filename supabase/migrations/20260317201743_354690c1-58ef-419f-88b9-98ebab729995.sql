
ALTER TABLE public.staking_deposits DROP CONSTRAINT staking_deposits_amount_sol_check;
ALTER TABLE public.staking_deposits ADD CONSTRAINT staking_deposits_amount_sol_check CHECK (amount_sol != 0);

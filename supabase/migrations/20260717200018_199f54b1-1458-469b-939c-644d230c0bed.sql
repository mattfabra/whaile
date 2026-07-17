INSERT INTO public.staking_deposits (wallet_address, type, amount_sol, exchange_rate)
SELECT '3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2', 'premium', -COALESCE(SUM(amount_sol), 0), 1
FROM public.staking_deposits
WHERE wallet_address = '3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2' AND type = 'premium'
HAVING COALESCE(SUM(amount_sol), 0) > 0.000001;
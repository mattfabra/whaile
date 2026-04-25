INSERT INTO public.farming_deposits (wallet_address, pool, amount_token_a, amount_token_b, auto_compound, created_at)
VALUES ('3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2', 'liq-USDT/USDC', 0.985756, 0.986436, false, NOW())
ON CONFLICT DO NOTHING;
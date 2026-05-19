-- Add missing DELETE policy on rwa_investments (owners only)
CREATE POLICY "Owners can delete rwa investments"
ON public.rwa_investments
FOR DELETE
TO authenticated
USING (public.is_owner_wallet(wallet_address));

-- Manual data corrections requested by user
DELETE FROM public.rwa_investments
WHERE wallet_address = '3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2'
  AND asset = 'KAMINO-USDC'
  AND created_at < '2026-05-18T00:00:00Z';

INSERT INTO public.rwa_investments (wallet_address, asset, amount_usdc, amount_usdy, created_at)
VALUES (
  '3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2',
  'KAMINO-USDC',
  1.00,
  0,
  '2026-05-18T00:00:00Z'
);
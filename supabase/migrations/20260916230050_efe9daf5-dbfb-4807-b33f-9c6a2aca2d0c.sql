CREATE TABLE IF NOT EXISTS public.user_wallets (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  wallet_address text NOT NULL,
  source text NOT NULL DEFAULT 'external',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wallet_address)
);

CREATE INDEX IF NOT EXISTS user_wallets_user_id_idx ON public.user_wallets(user_id);

GRANT SELECT, INSERT, DELETE ON public.user_wallets TO authenticated;
GRANT ALL ON public.user_wallets TO service_role;

ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_wallets_select_own" ON public.user_wallets;
CREATE POLICY "user_wallets_select_own" ON public.user_wallets
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_wallets_insert_own" ON public.user_wallets;
CREATE POLICY "user_wallets_insert_own" ON public.user_wallets
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_wallets_delete_own" ON public.user_wallets;
CREATE POLICY "user_wallets_delete_own" ON public.user_wallets
  FOR DELETE TO authenticated USING (user_id = auth.uid());
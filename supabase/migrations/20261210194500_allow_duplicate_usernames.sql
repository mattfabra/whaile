-- Usernames are display handles only — duplicates are allowed.
-- Identity remains user_id / wallet; WhatsApp stays one-number-per-user.

DROP INDEX IF EXISTS public.idx_profiles_username_unique;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_username_key;

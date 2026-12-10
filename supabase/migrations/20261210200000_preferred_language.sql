-- App / chat / WhatsApp language preference (pt | en).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'pt';

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_preferred_language_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_preferred_language_check
  CHECK (preferred_language IN ('pt', 'en'));

COMMENT ON COLUMN public.profiles.preferred_language IS
  'UI + Whaile chat + WhatsApp language: pt | en';

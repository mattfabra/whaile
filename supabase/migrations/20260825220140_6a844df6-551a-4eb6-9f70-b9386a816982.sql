ALTER TABLE public.pending_operations
ADD COLUMN IF NOT EXISTS confirmation_token_hash text;

CREATE UNIQUE INDEX IF NOT EXISTS pending_operations_confirmation_token_hash_idx
ON public.pending_operations (confirmation_token_hash)
WHERE confirmation_token_hash IS NOT NULL;

REVOKE SELECT (confirmation_token_hash) ON public.pending_operations FROM anon, authenticated;
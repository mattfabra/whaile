UPDATE public.pending_operations
SET status = 'expired', updated_at = now()
WHERE status = 'pending'
  AND confirmation_token_hash IS NULL;

ALTER TABLE public.pending_operations
  DROP CONSTRAINT IF EXISTS pending_operations_pending_requires_token;

ALTER TABLE public.pending_operations
  ADD CONSTRAINT pending_operations_pending_requires_token
  CHECK (status <> 'pending' OR confirmation_token_hash IS NOT NULL);

DROP FUNCTION IF EXISTS public.consume_pending_operation(uuid, text);
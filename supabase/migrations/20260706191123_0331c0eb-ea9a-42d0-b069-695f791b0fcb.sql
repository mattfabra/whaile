
DROP POLICY IF EXISTS "Users can view their own pairing codes" ON public.telegram_pairing_codes;
DROP POLICY IF EXISTS "Users can delete their own pairing codes" ON public.telegram_pairing_codes;

CREATE POLICY "Users can view their own pairing codes"
ON public.telegram_pairing_codes
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
);

CREATE POLICY "Users can delete their own pairing codes"
ON public.telegram_pairing_codes
FOR DELETE
TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
);

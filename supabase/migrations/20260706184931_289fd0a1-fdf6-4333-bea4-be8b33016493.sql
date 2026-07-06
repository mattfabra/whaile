
-- 1. whaile_fees: exclude anonymous authenticated sessions
DROP POLICY IF EXISTS "Users can read their own fees" ON public.whaile_fees;
CREATE POLICY "Users can read their own fees"
  ON public.whaile_fees
  FOR SELECT
  TO authenticated
  USING (
    COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND wallet_address IN (
      SELECT profiles.wallet_address
      FROM public.profiles
      WHERE profiles.user_id = auth.uid()
        AND profiles.wallet_address IS NOT NULL
    )
  );

-- 2. Add INSERT policy for mining_boosts owners so INVOKER function works
CREATE POLICY "Users can insert their own boosts"
  ON public.mining_boosts
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- 3. Convert client-facing SECURITY DEFINER functions to SECURITY INVOKER
CREATE OR REPLACE FUNCTION public.apply_time_lock_boost(p_user_id uuid, p_lock_days integer)
 RETURNS numeric
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
DECLARE
  v_multiplier NUMERIC;
BEGIN
  IF auth.uid() IS NULL OR p_user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Cannot apply boost for another user';
  END IF;

  IF p_lock_days IS NULL OR p_lock_days <= 0 THEN
    RAISE EXCEPTION 'Invalid lock days';
  END IF;

  v_multiplier := CASE
    WHEN p_lock_days >= 365 THEN 2.0
    WHEN p_lock_days >= 180 THEN 1.5
    WHEN p_lock_days >= 90 THEN 1.25
    WHEN p_lock_days >= 30 THEN 1.1
    ELSE 1.0
  END;

  INSERT INTO public.mining_boosts (
    user_id, boost_type, multiplier, end_date, metadata
  ) VALUES (
    p_user_id, 'time_lock', v_multiplier,
    now() + (p_lock_days || ' days')::interval,
    jsonb_build_object('lock_days', p_lock_days)
  );

  RETURN v_multiplier;
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_pending_operation(p_operation_id uuid, p_action text)
 RETURNS TABLE(success boolean, new_status text, reason text)
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO ''
AS $function$
DECLARE
  v_row public.pending_operations%ROWTYPE;
BEGIN
  IF p_action NOT IN ('confirmed','cancelled') THEN
    RETURN QUERY SELECT false, NULL::text, 'invalid_action'::text;
    RETURN;
  END IF;

  SELECT * INTO v_row FROM public.pending_operations
  WHERE id = p_operation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::text, 'not_found'::text;
    RETURN;
  END IF;

  IF v_row.status <> 'pending' THEN
    RETURN QUERY SELECT false, v_row.status, 'already_consumed'::text;
    RETURN;
  END IF;

  IF v_row.expires_at < now() THEN
    UPDATE public.pending_operations
      SET status = 'expired', updated_at = now()
      WHERE id = p_operation_id;
    RETURN QUERY SELECT false, 'expired'::text, 'expired'::text;
    RETURN;
  END IF;

  UPDATE public.pending_operations
    SET status = p_action, updated_at = now()
    WHERE id = p_operation_id;

  RETURN QUERY SELECT true, p_action, NULL::text;
END;
$function$;

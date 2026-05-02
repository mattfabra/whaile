
-- 1. Fix whaile_fees: restrict SELECT to fee owner (matching wallet)
DROP POLICY IF EXISTS "Anyone can read fees" ON public.whaile_fees;
CREATE POLICY "Service role can read all fees"
  ON public.whaile_fees
  FOR SELECT
  TO service_role
  USING (true);

-- Authenticated users can read only their own fee rows (via verified wallet on their profile)
CREATE POLICY "Users can read their own fees"
  ON public.whaile_fees
  FOR SELECT
  TO authenticated
  USING (
    wallet_address IN (
      SELECT wallet_address FROM public.profiles
      WHERE user_id = auth.uid() AND wallet_address IS NOT NULL
    )
  );

-- 2. Fix auth_nonces: scope service role policy to service_role only (not public)
DROP POLICY IF EXISTS "Service role can manage nonces" ON public.auth_nonces;
CREATE POLICY "Service role can manage nonces"
  ON public.auth_nonces
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 3. Fix monitoring_alerts: only service_role can update (not all authenticated users)
DROP POLICY IF EXISTS "Authenticated users can resolve alerts" ON public.monitoring_alerts;
-- Service role policy already exists for ALL operations

-- 4. Fix apply_time_lock_boost: enforce caller owns the user_id
CREATE OR REPLACE FUNCTION public.apply_time_lock_boost(p_user_id uuid, p_lock_days integer)
 RETURNS numeric
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_multiplier NUMERIC;
BEGIN
  -- Ownership guard: only allow callers to apply boosts to themselves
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
    user_id,
    boost_type,
    multiplier,
    end_date,
    metadata
  ) VALUES (
    p_user_id,
    'time_lock',
    v_multiplier,
    now() + (p_lock_days || ' days')::interval,
    jsonb_build_object('lock_days', p_lock_days)
  );

  RETURN v_multiplier;
END;
$function$;

-- 5. Fix update_updated_at_column: set search_path (linter SUPA_function_search_path_mutable)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

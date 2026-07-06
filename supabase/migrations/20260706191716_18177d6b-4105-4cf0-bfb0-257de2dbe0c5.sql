
-- === liquidity_mining_rewards: remove client UPDATE, add claim RPC ===
DROP POLICY IF EXISTS "Users can update their own rewards" ON public.liquidity_mining_rewards;

CREATE OR REPLACE FUNCTION public.claim_mining_rewards(p_reward_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated';
  END IF;
  IF p_reward_ids IS NULL OR array_length(p_reward_ids, 1) IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.liquidity_mining_rewards
     SET claimed = true,
         claimed_at = now()
   WHERE id = ANY(p_reward_ids)
     AND user_id = v_uid
     AND claimed = false;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_mining_rewards(uuid[]) FROM public;
GRANT EXECUTE ON FUNCTION public.claim_mining_rewards(uuid[]) TO authenticated;

-- === mining_boosts: remove client INSERT, harden apply_time_lock_boost as DEFINER ===
DROP POLICY IF EXISTS "Users can insert their own boosts" ON public.mining_boosts;

CREATE OR REPLACE FUNCTION public.apply_time_lock_boost(p_user_id uuid, p_lock_days integer)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_multiplier NUMERIC;
BEGIN
  IF auth.uid() IS NULL OR p_user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Cannot apply boost for another user';
  END IF;

  IF p_lock_days IS NULL OR p_lock_days <= 0 OR p_lock_days > 3650 THEN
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
$$;

REVOKE ALL ON FUNCTION public.apply_time_lock_boost(uuid, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.apply_time_lock_boost(uuid, integer) TO authenticated;

-- === whaile_fees: tighten insert WITH CHECK to prevent under-reporting ===
DROP POLICY IF EXISTS "Authenticated owners can insert fees" ON public.whaile_fees;

CREATE POLICY "Authenticated owners can insert fees"
ON public.whaile_fees
FOR INSERT
TO authenticated
WITH CHECK (
  COALESCE(((( SELECT auth.jwt() ) ->> 'is_anonymous'))::boolean, false) = false
  AND wallet_address IS NOT NULL
  AND length(wallet_address) > 30
  AND public.is_owner_wallet(wallet_address)
  AND feature IN ('swap','borrow','staking','farming','liquidity','rwa','yield')
  AND fee_amount IS NOT NULL AND fee_amount > 0 AND fee_amount < 1e12
  AND fee_amount_brl IS NOT NULL AND fee_amount_brl >= 0 AND fee_amount_brl < 1e12
  AND fee_token IS NOT NULL AND length(fee_token) BETWEEN 2 AND 20
);

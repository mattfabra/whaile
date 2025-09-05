-- Security Fix 3: Fix SECURITY DEFINER RPCs that bypass RLS
CREATE OR REPLACE FUNCTION public.calculate_user_portfolio_value(p_user_id uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Enforce access control - only allow users to query their own data
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Access denied: can only calculate own portfolio value';
  END IF;
  
  RETURN COALESCE((
    SELECT SUM(current_value)
    FROM public.positions
    WHERE user_id = p_user_id AND is_active = true
  ), 0);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_recent_transactions(p_user_id uuid, p_limit integer DEFAULT 10)
RETURNS TABLE(id uuid, transaction_type transaction_type, status transaction_status, from_asset text, to_asset text, from_amount numeric, to_amount numeric, created_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Enforce access control - only allow users to query their own data
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Access denied: can only view own transactions';
  END IF;
  
  RETURN QUERY
  SELECT 
    t.id,
    t.transaction_type,
    t.status,
    t.from_asset,
    t.to_asset,
    t.from_amount,
    t.to_amount,
    t.created_at
  FROM public.transactions t
  WHERE t.user_id = p_user_id
  ORDER BY t.created_at DESC
  LIMIT p_limit;
END;
$function$;

-- Security Fix 4: Tighten analytics policies
DROP POLICY IF EXISTS "Users can view their own analytics" ON public.analytics;
CREATE POLICY "Users can view their own analytics" 
ON public.analytics 
FOR SELECT 
USING (user_id = get_current_user_id());

-- Keep INSERT policy but make it more restrictive
DROP POLICY IF EXISTS "Users or anonymous can insert analytics (limited)" ON public.analytics;
CREATE POLICY "Authenticated users can insert analytics" 
ON public.analytics 
FOR INSERT 
WITH CHECK (user_id = get_current_user_id());

-- Security Fix 6: Add anti-replay protection for wallet signatures
CREATE TABLE IF NOT EXISTS public.auth_nonces (
  nonce text PRIMARY KEY,
  user_id uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  consumed boolean DEFAULT false NOT NULL,
  expires_at timestamp with time zone DEFAULT (now() + interval '5 minutes') NOT NULL
);

-- Enable RLS on nonces table
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;

-- Create policies for nonces
CREATE POLICY "Users can view their own nonces" 
ON public.auth_nonces 
FOR SELECT 
USING (user_id = get_current_user_id() OR user_id IS NULL);

CREATE POLICY "Service role can manage nonces" 
ON public.auth_nonces 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Function to generate and retrieve nonce
CREATE OR REPLACE FUNCTION public.generate_auth_nonce(p_user_id uuid DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  new_nonce text;
BEGIN
  -- Generate a random nonce
  new_nonce := encode(gen_random_bytes(32), 'hex');
  
  -- Clean up expired nonces
  DELETE FROM public.auth_nonces 
  WHERE expires_at < now();
  
  -- Insert new nonce
  INSERT INTO public.auth_nonces (nonce, user_id, expires_at)
  VALUES (new_nonce, p_user_id, now() + interval '5 minutes');
  
  RETURN new_nonce;
END;
$function$;

-- Function to consume nonce
CREATE OR REPLACE FUNCTION public.consume_auth_nonce(p_nonce text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  nonce_record RECORD;
BEGIN
  -- Get and lock the nonce
  SELECT * INTO nonce_record 
  FROM public.auth_nonces 
  WHERE nonce = p_nonce 
  FOR UPDATE;
  
  -- Check if nonce exists and is valid
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Check if already consumed
  IF nonce_record.consumed THEN
    RETURN false;
  END IF;
  
  -- Check if expired
  IF nonce_record.expires_at < now() THEN
    DELETE FROM public.auth_nonces WHERE nonce = p_nonce;
    RETURN false;
  END IF;
  
  -- Mark as consumed
  UPDATE public.auth_nonces 
  SET consumed = true 
  WHERE nonce = p_nonce;
  
  RETURN true;
END;
$function$;

-- Grant appropriate permissions
GRANT EXECUTE ON FUNCTION public.generate_auth_nonce TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_auth_nonce TO service_role;
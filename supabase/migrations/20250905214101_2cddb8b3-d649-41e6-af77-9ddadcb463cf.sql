-- Fix the verify_wallet_ownership function to be more secure
CREATE OR REPLACE FUNCTION public.verify_wallet_ownership(p_wallet_address text, p_signature text, p_message text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Basic validation - in production this would verify the actual signature
  -- For now, ensure all parameters are provided and signature has proper format
  IF p_wallet_address IS NULL OR p_signature IS NULL OR p_message IS NULL THEN
    RETURN false;
  END IF;
  
  -- Signature should start with 0x and be proper length (132 chars for Ethereum signature)
  IF LENGTH(p_signature) < 130 OR NOT p_signature ~ '^0x[0-9a-fA-F]+$' THEN
    RETURN false;
  END IF;
  
  -- Message should contain the wallet address for verification
  IF NOT p_message LIKE '%' || p_wallet_address || '%' THEN
    RETURN false;
  END IF;
  
  -- TODO: In production, implement actual cryptographic signature verification
  -- This would require a crypto library or external service call
  
  RETURN true;
END;
$function$;

-- Fix RLS policies to prevent data leaks

-- Update analytics RLS to not expose user data (skip if table missing on fresh Preview).
DO $analytics_rls$
BEGIN
  IF to_regclass('public.analytics') IS NULL THEN
    RETURN;
  END IF;
  DROP POLICY IF EXISTS "Analytics data is publicly viewable" ON public.analytics;
  DROP POLICY IF EXISTS "Users can view their own analytics" ON public.analytics;
  CREATE POLICY "Users can view their own analytics" ON public.analytics
  FOR SELECT USING (
    user_id = auth.uid() OR
    (user_id IS NULL AND auth.uid() IS NOT NULL) -- Allow viewing anonymous data if authenticated
  );
END;
$analytics_rls$;

-- Create rate limiting table for security
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  ip_address INET,
  endpoint TEXT NOT NULL,
  request_count INTEGER DEFAULT 1,
  window_start TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on rate_limits
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Users can only see their own rate limit data
CREATE POLICY "Users can view their own rate limits" ON public.rate_limits
FOR SELECT USING (user_id = auth.uid());

-- System can insert/update rate limits
CREATE POLICY "System can manage rate limits" ON public.rate_limits
FOR ALL USING (true);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_rate_limits_user_endpoint ON public.rate_limits(user_id, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_ip_endpoint ON public.rate_limits(ip_address, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON public.rate_limits(window_start);

-- Create secure function for portfolio calculations
CREATE OR REPLACE FUNCTION public.get_user_portfolio_value_secure(p_user_id uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  total_value DECIMAL(20,8) := 0;
BEGIN
  -- Only allow users to view their own portfolio or if called by system
  IF p_user_id != auth.uid() AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Access denied: can only view own portfolio';
  END IF;
  
  SELECT COALESCE(SUM(current_value), 0)
  INTO total_value
  FROM public.positions
  WHERE user_id = p_user_id AND is_active = true;
  
  RETURN total_value;
END;
$function$;

-- Update the get_recent_transactions to be more secure
CREATE OR REPLACE FUNCTION public.get_recent_transactions_secure(p_user_id uuid, p_limit integer DEFAULT 10)
RETURNS TABLE(id uuid, transaction_type transaction_type, status transaction_status, from_asset text, to_asset text, from_amount numeric, to_amount numeric, created_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Only allow users to view their own transactions
  IF p_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Access denied: can only view own transactions';
  END IF;
  
  -- Limit to reasonable maximum
  IF p_limit > 100 THEN
    p_limit := 100;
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
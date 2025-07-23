-- =============================================
-- CORREÇÃO DOS AVISOS DE SEGURANÇA
-- =============================================

-- Recriar function get_current_user_id com search_path seguro
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS UUID 
LANGUAGE SQL 
SECURITY DEFINER 
STABLE
SET search_path = ''
AS $$
  SELECT auth.uid();
$$;

-- Recriar function update_updated_at_column com search_path seguro
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Recriar function calculate_user_portfolio_value com search_path seguro
CREATE OR REPLACE FUNCTION public.calculate_user_portfolio_value(p_user_id UUID)
RETURNS DECIMAL(20,8) 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  total_value DECIMAL(20,8) := 0;
BEGIN
  SELECT COALESCE(SUM(current_value), 0)
  INTO total_value
  FROM public.positions
  WHERE user_id = p_user_id AND is_active = true;
  
  RETURN total_value;
END;
$$;

-- Recriar function get_recent_transactions com search_path seguro
CREATE OR REPLACE FUNCTION public.get_recent_transactions(p_user_id UUID, p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  id UUID,
  transaction_type public.transaction_type,
  status public.transaction_status,
  from_asset TEXT,
  to_asset TEXT,
  from_amount DECIMAL(20,8),
  to_amount DECIMAL(20,8),
  created_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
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
$$;
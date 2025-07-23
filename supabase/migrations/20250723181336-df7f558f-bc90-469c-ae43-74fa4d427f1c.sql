-- Insert initial DEX pools
INSERT INTO public.pools (
  name,
  pool_type,
  token0_address,
  token0_symbol,
  token1_address,
  token1_symbol,
  reserve0,
  reserve1,
  total_value_locked,
  volume_24h,
  fees_24h,
  apy,
  fee_rate,
  is_active,
  is_verified
) VALUES 
(
  'ETH/USDC',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D49A',
  'ETH',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4977',
  'USDC',
  125.5,
  250000.0,
  500000.0,
  125000.0,
  375.0,
  12.5,
  0.003,
  true,
  true
),
(
  'BTC/ETH',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4988',
  'BTC',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D49A',
  'ETH',
  2.5,
  45.8,
  180000.0,
  45000.0,
  135.0,
  15.2,
  0.003,
  true,
  true
),
(
  'USDC/USDT',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4977',
  'USDC',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4966',
  'USDT',
  150000.0,
  149500.0,
  300000.0,
  75000.0,
  150.0,
  8.5,
  0.001,
  true,
  true
),
(
  'LINK/ETH',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4955',
  'LINK',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D49A',
  'ETH',
  5000.0,
  25.0,
  95000.0,
  18000.0,
  54.0,
  18.7,
  0.003,
  true,
  true
),
(
  'UNI/ETH',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4944',
  'UNI',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D49A',
  'ETH',
  8000.0,
  35.2,
  120000.0,
  22000.0,
  66.0,
  22.1,
  0.003,
  true,
  false
),
(
  'MATIC/USDC',
  'liquidity',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4933',
  'MATIC',
  '0xA0b86a33E6441f8C8792347D6C8Fb8a7d8A7D4977',
  'USDC',
  50000.0,
  45000.0,
  90000.0,
  15000.0,
  37.5,
  16.8,
  0.0025,
  true,
  true
);

-- Create function to get pool by token pair
CREATE OR REPLACE FUNCTION public.get_pool_by_tokens(
  p_token0 TEXT,
  p_token1 TEXT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  pool_type pool_type,
  token0_address TEXT,
  token0_symbol TEXT,
  token1_address TEXT,
  token1_symbol TEXT,
  reserve0 NUMERIC,
  reserve1 NUMERIC,
  total_value_locked NUMERIC,
  volume_24h NUMERIC,
  apy NUMERIC,
  fee_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.name,
    p.pool_type,
    p.token0_address,
    p.token0_symbol,
    p.token1_address,
    p.token1_symbol,
    p.reserve0,
    p.reserve1,
    p.total_value_locked,
    p.volume_24h,
    p.apy,
    p.fee_rate
  FROM public.pools p
  WHERE 
    (p.token0_symbol = p_token0 AND p.token1_symbol = p_token1) OR
    (p.token0_symbol = p_token1 AND p.token1_symbol = p_token0)
    AND p.is_active = true
  LIMIT 1;
END;
$$;

-- Function to calculate swap output
CREATE OR REPLACE FUNCTION public.calculate_swap_output(
  p_pool_id UUID,
  p_amount_in NUMERIC,
  p_token_in TEXT
)
RETURNS TABLE (
  amount_out NUMERIC,
  price_impact NUMERIC,
  fee NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  pool_record RECORD;
  reserve_in NUMERIC;
  reserve_out NUMERIC;
  amount_in_with_fee NUMERIC;
  numerator NUMERIC;
  denominator NUMERIC;
  calculated_amount_out NUMERIC;
  calculated_price_impact NUMERIC;
  calculated_fee NUMERIC;
BEGIN
  -- Get pool data
  SELECT * INTO pool_record
  FROM public.pools
  WHERE id = p_pool_id AND is_active = true;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pool not found or inactive';
  END IF;
  
  -- Determine which token is being swapped
  IF pool_record.token0_symbol = p_token_in THEN
    reserve_in := pool_record.reserve0;
    reserve_out := pool_record.reserve1;
  ELSIF pool_record.token1_symbol = p_token_in THEN
    reserve_in := pool_record.reserve1;
    reserve_out := pool_record.reserve0;
  ELSE
    RAISE EXCEPTION 'Token not found in pool';
  END IF;
  
  -- Calculate fee
  calculated_fee := p_amount_in * pool_record.fee_rate;
  amount_in_with_fee := p_amount_in - calculated_fee;
  
  -- Calculate output using constant product formula: x * y = k
  numerator := amount_in_with_fee * reserve_out;
  denominator := reserve_in + amount_in_with_fee;
  calculated_amount_out := numerator / denominator;
  
  -- Calculate price impact
  calculated_price_impact := (calculated_amount_out / reserve_out) * 100;
  
  RETURN QUERY SELECT calculated_amount_out, calculated_price_impact, calculated_fee;
END;
$$;
-- Create liquidity_mining_rewards table
CREATE TABLE IF NOT EXISTS public.liquidity_mining_rewards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  position_id UUID REFERENCES public.positions(id) ON DELETE CASCADE,
  pool_id UUID REFERENCES public.pools(id) ON DELETE CASCADE,
  reward_amount NUMERIC NOT NULL DEFAULT 0,
  reward_token TEXT NOT NULL DEFAULT 'WHAILE',
  claimed BOOLEAN NOT NULL DEFAULT false,
  claimed_at TIMESTAMP WITH TIME ZONE,
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  apy NUMERIC,
  boost_multiplier NUMERIC DEFAULT 1.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create mining_boosts table
CREATE TABLE IF NOT EXISTS public.mining_boosts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  boost_type TEXT NOT NULL, -- 'time_lock', 'large_stake', 'early_bird', 'loyalty'
  multiplier NUMERIC NOT NULL DEFAULT 1.0,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create reward_distribution_history table
CREATE TABLE IF NOT EXISTS public.reward_distribution_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pool_id UUID REFERENCES public.pools(id),
  total_rewards_distributed NUMERIC NOT NULL,
  total_recipients INTEGER NOT NULL,
  distribution_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.liquidity_mining_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mining_boosts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_distribution_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for liquidity_mining_rewards
CREATE POLICY "Users can view their own rewards"
ON public.liquidity_mining_rewards
FOR SELECT
USING (user_id = get_current_user_id());

CREATE POLICY "Users can update their own rewards"
ON public.liquidity_mining_rewards
FOR UPDATE
USING (user_id = get_current_user_id());

-- RLS Policies for mining_boosts
CREATE POLICY "Users can view their own boosts"
ON public.mining_boosts
FOR SELECT
USING (user_id = get_current_user_id());

CREATE POLICY "Service role can manage boosts"
ON public.mining_boosts
FOR ALL
USING (true)
WITH CHECK (true);

-- RLS Policies for reward_distribution_history
CREATE POLICY "Anyone can view distribution history"
ON public.reward_distribution_history
FOR SELECT
USING (true);

-- Create indexes
CREATE INDEX idx_rewards_user_id ON public.liquidity_mining_rewards(user_id);
CREATE INDEX idx_rewards_position_id ON public.liquidity_mining_rewards(position_id);
CREATE INDEX idx_rewards_pool_id ON public.liquidity_mining_rewards(pool_id);
CREATE INDEX idx_rewards_claimed ON public.liquidity_mining_rewards(claimed);
CREATE INDEX idx_boosts_user_id ON public.mining_boosts(user_id);
CREATE INDEX idx_boosts_active ON public.mining_boosts(is_active);

-- Create function to calculate mining rewards
CREATE OR REPLACE FUNCTION public.calculate_mining_rewards(
  p_user_id UUID,
  p_position_id UUID,
  p_duration_days NUMERIC
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_staked_amount NUMERIC;
  v_base_apy NUMERIC;
  v_boost_multiplier NUMERIC := 1.0;
  v_daily_rate NUMERIC;
  v_rewards NUMERIC;
BEGIN
  -- Get position amount and APY
  SELECT amount, apy INTO v_staked_amount, v_base_apy
  FROM public.positions
  WHERE id = p_position_id AND user_id = p_user_id;
  
  IF v_staked_amount IS NULL THEN
    RETURN 0;
  END IF;
  
  -- Get active boost multiplier
  SELECT COALESCE(SUM(multiplier), 1.0) INTO v_boost_multiplier
  FROM public.mining_boosts
  WHERE user_id = p_user_id 
    AND is_active = true
    AND (end_date IS NULL OR end_date > now());
  
  -- Calculate daily rewards
  v_daily_rate := (v_base_apy / 100 / 365);
  v_rewards := v_staked_amount * v_daily_rate * p_duration_days * v_boost_multiplier;
  
  RETURN v_rewards;
END;
$$;

-- Create function to apply time-lock boost
CREATE OR REPLACE FUNCTION public.apply_time_lock_boost(
  p_user_id UUID,
  p_lock_days INTEGER
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_multiplier NUMERIC;
BEGIN
  -- Calculate multiplier based on lock period
  v_multiplier := CASE
    WHEN p_lock_days >= 365 THEN 2.0  -- 100% boost for 1 year
    WHEN p_lock_days >= 180 THEN 1.5  -- 50% boost for 6 months
    WHEN p_lock_days >= 90 THEN 1.25  -- 25% boost for 3 months
    WHEN p_lock_days >= 30 THEN 1.1   -- 10% boost for 1 month
    ELSE 1.0
  END;
  
  -- Insert boost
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
$$;

-- Create trigger for updated_at
CREATE TRIGGER update_mining_rewards_updated_at
BEFORE UPDATE ON public.liquidity_mining_rewards
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
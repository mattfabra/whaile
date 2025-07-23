-- =============================================
-- FASE 1: DATABASE SCHEMA PARA DEX COMPLETA
-- =============================================

-- 1. ENUMS PARA TIPOS DE DADOS
CREATE TYPE public.transaction_type AS ENUM (
  'swap', 'buy', 'sell', 'deposit', 'withdraw', 
  'stake', 'unstake', 'lend', 'borrow', 'repay',
  'claim_rewards', 'add_liquidity', 'remove_liquidity',
  'insurance_contribute', 'insurance_claim'
);

CREATE TYPE public.transaction_status AS ENUM (
  'pending', 'confirmed', 'failed', 'cancelled'
);

CREATE TYPE public.position_type AS ENUM (
  'lending', 'borrowing', 'staking', 'liquidity', 'insurance'
);

CREATE TYPE public.pool_type AS ENUM (
  'swap', 'lending', 'staking', 'insurance'
);

CREATE TYPE public.notification_type AS ENUM (
  'transaction', 'position_update', 'price_alert', 
  'liquidation_warning', 'governance', 'system'
);

-- 2. PROFILES TABLE (não usar foreign key para auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE, -- referencia auth.users.id mas sem FK
  wallet_address TEXT,
  display_name TEXT,
  email TEXT,
  avatar_url TEXT,
  bio TEXT,
  preferences JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. TRANSACTIONS TABLE
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tx_hash TEXT UNIQUE,
  transaction_type public.transaction_type NOT NULL,
  status public.transaction_status DEFAULT 'pending',
  
  -- Assets involved
  from_asset TEXT,
  to_asset TEXT,
  from_amount DECIMAL(20,8),
  to_amount DECIMAL(20,8),
  
  -- Pricing
  price DECIMAL(20,8),
  gas_fee DECIMAL(20,8),
  protocol_fee DECIMAL(20,8),
  slippage DECIMAL(5,4),
  
  -- Blockchain data
  chain_id INTEGER DEFAULT 1,
  block_number BIGINT,
  block_timestamp TIMESTAMP WITH TIME ZONE,
  
  -- Additional data
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. POOLS TABLE
CREATE TABLE public.pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_address TEXT UNIQUE,
  pool_type public.pool_type NOT NULL,
  name TEXT NOT NULL,
  
  -- Pool composition
  token0_address TEXT NOT NULL,
  token1_address TEXT,
  token0_symbol TEXT NOT NULL,
  token1_symbol TEXT,
  
  -- Pool metrics
  total_value_locked DECIMAL(20,8) DEFAULT 0,
  volume_24h DECIMAL(20,8) DEFAULT 0,
  fees_24h DECIMAL(20,8) DEFAULT 0,
  apy DECIMAL(8,4) DEFAULT 0,
  
  -- Pool parameters
  fee_rate DECIMAL(8,6) DEFAULT 0.003,
  reserve0 DECIMAL(20,8) DEFAULT 0,
  reserve1 DECIMAL(20,8) DEFAULT 0,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. POSITIONS TABLE
CREATE TABLE public.positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pool_id UUID REFERENCES public.pools(id),
  position_type public.position_type NOT NULL,
  
  -- Position details
  asset_symbol TEXT NOT NULL,
  amount DECIMAL(20,8) NOT NULL,
  initial_value DECIMAL(20,8) NOT NULL,
  current_value DECIMAL(20,8) DEFAULT 0,
  
  -- Yields and rewards
  earned_rewards DECIMAL(20,8) DEFAULT 0,
  pending_rewards DECIMAL(20,8) DEFAULT 0,
  apy DECIMAL(8,4) DEFAULT 0,
  
  -- Lending/Borrowing specific
  collateral_asset TEXT,
  collateral_amount DECIMAL(20,8),
  health_factor DECIMAL(8,4),
  liquidation_threshold DECIMAL(8,4),
  
  -- Insurance specific
  coverage_amount DECIMAL(20,8),
  premium_paid DECIMAL(20,8),
  expiry_date TIMESTAMP WITH TIME ZONE,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Timestamps
  opened_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  closed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. NOTIFICATIONS TABLE
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  notification_type public.notification_type NOT NULL,
  
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  
  -- Status
  is_read BOOLEAN DEFAULT false,
  is_important BOOLEAN DEFAULT false,
  
  -- Additional data
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- 7. ANALYTICS TABLE
CREATE TABLE public.analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  
  -- Event tracking
  event_name TEXT NOT NULL,
  event_data JSONB DEFAULT '{}',
  
  -- Session info
  session_id TEXT,
  user_agent TEXT,
  ip_address INET,
  
  -- Metrics
  value DECIMAL(20,8),
  currency TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 8. PRICE_HISTORY TABLE (para charts)
CREATE TABLE public.price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_symbol TEXT NOT NULL,
  price DECIMAL(20,8) NOT NULL,
  volume_24h DECIMAL(20,8),
  market_cap DECIMAL(20,8),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- =============================================
-- RLS POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;

-- Security definer function para pegar user_id
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS UUID AS $$
  SELECT auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- PROFILES policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (user_id = get_current_user_id());

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (user_id = get_current_user_id());

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (user_id = get_current_user_id());

-- TRANSACTIONS policies
CREATE POLICY "Users can view their own transactions" 
ON public.transactions FOR SELECT 
USING (user_id = get_current_user_id());

CREATE POLICY "Users can insert their own transactions" 
ON public.transactions FOR INSERT 
WITH CHECK (user_id = get_current_user_id());

CREATE POLICY "Users can update their own transactions" 
ON public.transactions FOR UPDATE 
USING (user_id = get_current_user_id());

-- POOLS policies (public read)
CREATE POLICY "Anyone can view pools" 
ON public.pools FOR SELECT 
USING (true);

-- POSITIONS policies
CREATE POLICY "Users can view their own positions" 
ON public.positions FOR SELECT 
USING (user_id = get_current_user_id());

CREATE POLICY "Users can insert their own positions" 
ON public.positions FOR INSERT 
WITH CHECK (user_id = get_current_user_id());

CREATE POLICY "Users can update their own positions" 
ON public.positions FOR UPDATE 
USING (user_id = get_current_user_id());

-- NOTIFICATIONS policies
CREATE POLICY "Users can view their own notifications" 
ON public.notifications FOR SELECT 
USING (user_id = get_current_user_id());

CREATE POLICY "Users can update their own notifications" 
ON public.notifications FOR UPDATE 
USING (user_id = get_current_user_id());

-- ANALYTICS policies
CREATE POLICY "Users can view their own analytics" 
ON public.analytics FOR SELECT 
USING (user_id = get_current_user_id() OR user_id IS NULL);

CREATE POLICY "Anyone can insert analytics" 
ON public.analytics FOR INSERT 
WITH CHECK (true);

-- PRICE_HISTORY policies (public read)
CREATE POLICY "Anyone can view price history" 
ON public.price_history FOR SELECT 
USING (true);

-- =============================================
-- INDEXES PARA PERFORMANCE
-- =============================================

-- Profiles indexes
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_wallet_address ON public.profiles(wallet_address);

-- Transactions indexes
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_tx_hash ON public.transactions(tx_hash);
CREATE INDEX idx_transactions_type_status ON public.transactions(transaction_type, status);
CREATE INDEX idx_transactions_created_at ON public.transactions(created_at DESC);

-- Pools indexes
CREATE INDEX idx_pools_type ON public.pools(pool_type);
CREATE INDEX idx_pools_tokens ON public.pools(token0_symbol, token1_symbol);
CREATE INDEX idx_pools_tvl ON public.pools(total_value_locked DESC);

-- Positions indexes
CREATE INDEX idx_positions_user_id ON public.positions(user_id);
CREATE INDEX idx_positions_pool_id ON public.positions(pool_id);
CREATE INDEX idx_positions_type ON public.positions(position_type);
CREATE INDEX idx_positions_active ON public.positions(is_active);

-- Notifications indexes
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- Analytics indexes
CREATE INDEX idx_analytics_user_id ON public.analytics(user_id);
CREATE INDEX idx_analytics_event ON public.analytics(event_name);
CREATE INDEX idx_analytics_created_at ON public.analytics(created_at DESC);

-- Price history indexes
CREATE INDEX idx_price_history_symbol ON public.price_history(asset_symbol);
CREATE INDEX idx_price_history_timestamp ON public.price_history(timestamp DESC);
CREATE UNIQUE INDEX idx_price_history_symbol_timestamp ON public.price_history(asset_symbol, timestamp);

-- =============================================
-- TRIGGERS PARA UPDATED_AT
-- =============================================

-- Function para atualizar updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para todas as tabelas relevantes
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pools_updated_at
  BEFORE UPDATE ON public.pools
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_positions_updated_at
  BEFORE UPDATE ON public.positions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- FUNCTIONS UTILITÁRIAS
-- =============================================

-- Function para calcular portfolio value
CREATE OR REPLACE FUNCTION public.calculate_user_portfolio_value(p_user_id UUID)
RETURNS DECIMAL(20,8) AS $$
DECLARE
  total_value DECIMAL(20,8) := 0;
BEGIN
  SELECT COALESCE(SUM(current_value), 0)
  INTO total_value
  FROM public.positions
  WHERE user_id = p_user_id AND is_active = true;
  
  RETURN total_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function para buscar transações recentes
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
) AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
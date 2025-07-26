-- Create pool verification and security tables
CREATE TABLE IF NOT EXISTS public.pool_verification (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id UUID NOT NULL REFERENCES public.pools(id),
    verification_type TEXT NOT NULL CHECK (verification_type IN ('manual', 'automated', 'community')),
    verified_by UUID,
    verification_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
    verification_hash TEXT,
    metadata JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create token whitelist for security (fixed)
CREATE TABLE IF NOT EXISTS public.token_whitelist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_address TEXT NOT NULL UNIQUE,
    token_symbol TEXT NOT NULL,
    token_name TEXT NOT NULL,
    decimals INTEGER NOT NULL DEFAULT 18,
    is_verified BOOLEAN DEFAULT false,
    risk_level TEXT DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
    added_by UUID,
    verification_source TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create price oracle table for real price feeds
CREATE TABLE IF NOT EXISTS public.price_oracles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_symbol TEXT NOT NULL,
    oracle_type TEXT NOT NULL CHECK (oracle_type IN ('chainlink', 'uniswap_v3', 'coingecko', 'binance')),
    price NUMERIC NOT NULL,
    confidence_score NUMERIC DEFAULT 1.0,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
    metadata JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true
);

-- Create unique constraint on price oracles
ALTER TABLE public.price_oracles 
ADD CONSTRAINT IF NOT EXISTS unique_token_oracle 
UNIQUE (token_symbol, oracle_type);

-- Create transaction monitoring table
CREATE TABLE IF NOT EXISTS public.transaction_monitoring (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tx_hash TEXT NOT NULL UNIQUE,
    user_id UUID NOT NULL,
    transaction_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'rejected')),
    chain_id INTEGER NOT NULL DEFAULT 1,
    block_number BIGINT,
    gas_used NUMERIC,
    gas_price NUMERIC,
    actual_fee NUMERIC,
    confirmation_count INTEGER DEFAULT 0,
    risk_score NUMERIC DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create rate limiting table with unique constraints
CREATE TABLE IF NOT EXISTS public.rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    ip_address INET,
    endpoint TEXT NOT NULL,
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMP WITH TIME ZONE DEFAULT now(),
    is_blocked BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id, ip_address, endpoint, window_start)
);

-- Enable RLS on new tables
ALTER TABLE public.pool_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.token_whitelist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_oracles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_monitoring ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view pool verifications" ON public.pool_verification
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view whitelisted tokens" ON public.token_whitelist
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view price oracles" ON public.price_oracles
    FOR SELECT USING (true);

CREATE POLICY "Users can view their own transaction monitoring" ON public.transaction_monitoring
    FOR SELECT USING (user_id = get_current_user_id());

CREATE POLICY "Users can insert their own transaction monitoring" ON public.transaction_monitoring
    FOR INSERT WITH CHECK (user_id = get_current_user_id());

CREATE POLICY "Users can update their own transaction monitoring" ON public.transaction_monitoring
    FOR UPDATE USING (user_id = get_current_user_id());

CREATE POLICY "Users can view their own rate limits" ON public.rate_limits
    FOR SELECT USING (user_id = get_current_user_id() OR user_id IS NULL);

-- Insert verified tokens into whitelist (with conflict handling)
INSERT INTO public.token_whitelist (token_address, token_symbol, token_name, decimals, is_verified, risk_level, verification_source) VALUES
    ('0xdAC17F958D2ee523a2206206994597C13D831ec7', 'USDT', 'Tether USD', 6, true, 'low', 'manual'),
    ('0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', 'ETH', 'Ethereum', 18, true, 'low', 'manual'),
    ('0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', 'BTC', 'Wrapped Bitcoin', 8, true, 'low', 'manual'),
    ('0xB8c77482e45F1F44dE1745F52C74426C631bDD52', 'BNB', 'Binance Coin', 18, true, 'low', 'manual'),
    ('0x514910771AF9Ca656af840dff83E8264EcF986CA', 'LINK', 'Chainlink', 18, true, 'low', 'manual'),
    ('0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', 'UNI', 'Uniswap', 18, true, 'medium', 'manual')
ON CONFLICT (token_address) DO NOTHING;

-- Remove old test pools
DELETE FROM public.pools WHERE name LIKE '%Pool%';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_pool_verification_pool_id ON public.pool_verification(pool_id);
CREATE INDEX IF NOT EXISTS idx_token_whitelist_address ON public.token_whitelist(token_address);
CREATE INDEX IF NOT EXISTS idx_token_whitelist_symbol ON public.token_whitelist(token_symbol);
CREATE INDEX IF NOT EXISTS idx_price_oracles_symbol ON public.price_oracles(token_symbol);
CREATE INDEX IF NOT EXISTS idx_price_oracles_updated ON public.price_oracles(last_updated);
CREATE INDEX IF NOT EXISTS idx_transaction_monitoring_hash ON public.transaction_monitoring(tx_hash);
CREATE INDEX IF NOT EXISTS idx_transaction_monitoring_user ON public.transaction_monitoring(user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_user ON public.rate_limits(user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_ip ON public.rate_limits(ip_address);
-- Expand profiles table with security and verification fields
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS username text UNIQUE,
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS two_factor_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS two_factor_secret text,
ADD COLUMN IF NOT EXISTS backup_codes text[],
ADD COLUMN IF NOT EXISTS trusted_devices jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS kyc_status text DEFAULT 'none' CHECK (kyc_status IN ('none', 'pending', 'approved', 'rejected')),
ADD COLUMN IF NOT EXISTS kyc_level integer DEFAULT 0 CHECK (kyc_level >= 0 AND kyc_level <= 2),
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamp with time zone;

-- Create index on username for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Create security_sessions table for tracking logins
CREATE TABLE IF NOT EXISTS public.security_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_info jsonb DEFAULT '{}'::jsonb,
  ip_address inet,
  user_agent text,
  is_trusted boolean DEFAULT false,
  last_activity timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + interval '30 days')
);

-- Enable RLS on security_sessions
ALTER TABLE public.security_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies for security_sessions
CREATE POLICY "Users can view their own sessions"
ON public.security_sessions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions"
ON public.security_sessions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.security_sessions
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
ON public.security_sessions
FOR DELETE
USING (auth.uid() = user_id);

-- Create login_attempts table for rate limiting
CREATE TABLE IF NOT EXISTS public.login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  ip_address inet,
  success boolean DEFAULT false,
  failure_reason text,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on login_attempts
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

-- RLS policy for login_attempts (only service role can access)
CREATE POLICY "Service role can manage login attempts"
ON public.login_attempts
FOR ALL
USING (auth.role() = 'service_role');

-- Create suspicious_activities table for security monitoring
CREATE TABLE IF NOT EXISTS public.suspicious_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  severity text DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  details jsonb DEFAULT '{}'::jsonb,
  ip_address inet,
  resolved boolean DEFAULT false,
  resolved_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on suspicious_activities
ALTER TABLE public.suspicious_activities ENABLE ROW LEVEL SECURITY;

-- RLS policies for suspicious_activities
CREATE POLICY "Users can view their own suspicious activities"
ON public.suspicious_activities
FOR SELECT
USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_security_sessions_user_id ON public.security_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON public.login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON public.login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_suspicious_activities_user_id ON public.suspicious_activities(user_id);

-- Create function to clean up old login attempts
CREATE OR REPLACE FUNCTION public.cleanup_old_login_attempts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.login_attempts
  WHERE created_at < now() - interval '7 days';
END;
$$;

-- Create function to check if email is verified
CREATE OR REPLACE FUNCTION public.is_email_verified(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email_verified FROM public.profiles WHERE user_id = p_user_id;
$$;
-- Fix search_path for monitoring functions
-- Drop trigger first, then function
DROP TRIGGER IF EXISTS update_monitoring_alerts_updated_at ON public.monitoring_alerts;
DROP FUNCTION IF EXISTS public.update_monitoring_alert_timestamp();

-- Recreate function with proper search_path
CREATE OR REPLACE FUNCTION public.update_monitoring_alert_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER update_monitoring_alerts_updated_at
  BEFORE UPDATE ON public.monitoring_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_monitoring_alert_timestamp();
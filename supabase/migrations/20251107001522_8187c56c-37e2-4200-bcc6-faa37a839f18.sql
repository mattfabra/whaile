-- Create monitoring_metrics table for storing system metrics
CREATE TABLE IF NOT EXISTS public.monitoring_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL CHECK (metric_type IN ('system_health', 'performance', 'uptime', 'error', 'user_activity')),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create monitoring_alerts table for system alerts
CREATE TABLE IF NOT EXISTS public.monitoring_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL CHECK (alert_type IN ('critical', 'warning', 'info')),
  alert_category TEXT NOT NULL CHECK (alert_category IN ('system', 'performance', 'error', 'security', 'uptime')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_monitoring_metrics_type_timestamp ON public.monitoring_metrics(metric_type, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_monitoring_metrics_timestamp ON public.monitoring_metrics(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_monitoring_alerts_resolved ON public.monitoring_alerts(resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_monitoring_alerts_type ON public.monitoring_alerts(alert_type, created_at DESC);

-- Enable RLS
ALTER TABLE public.monitoring_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for monitoring_metrics
CREATE POLICY "Service role can manage metrics"
  ON public.monitoring_metrics
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view metrics"
  ON public.monitoring_metrics
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- RLS Policies for monitoring_alerts
CREATE POLICY "Service role can manage alerts"
  ON public.monitoring_alerts
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view alerts"
  ON public.monitoring_alerts
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can resolve alerts"
  ON public.monitoring_alerts
  FOR UPDATE
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Create function to clean up old metrics (keep last 30 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_monitoring_metrics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.monitoring_metrics
  WHERE timestamp < now() - interval '30 days';
END;
$$;

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION public.update_monitoring_alert_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_monitoring_alerts_updated_at
  BEFORE UPDATE ON public.monitoring_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_monitoring_alert_timestamp();
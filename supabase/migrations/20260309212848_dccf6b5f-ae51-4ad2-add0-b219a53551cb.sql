
-- Fix 1: Remove overly broad profile SELECT policy
DROP POLICY IF EXISTS "Users can view profiles by wallet address" ON public.profiles;

-- Fix 2: Scope monitoring_metrics "service role" policy to service_role only
DROP POLICY IF EXISTS "Service role can manage metrics" ON public.monitoring_metrics;
CREATE POLICY "Service role can manage metrics"
  ON public.monitoring_metrics FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- Fix 3: Scope monitoring_alerts "service role" policy to service_role only
DROP POLICY IF EXISTS "Service role can manage alerts" ON public.monitoring_alerts;
CREATE POLICY "Service role can manage alerts"
  ON public.monitoring_alerts FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- Fix 4: Scope alert resolution to authenticated users only
DROP POLICY IF EXISTS "Authenticated users can resolve alerts" ON public.monitoring_alerts;
CREATE POLICY "Authenticated users can resolve alerts"
  ON public.monitoring_alerts FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

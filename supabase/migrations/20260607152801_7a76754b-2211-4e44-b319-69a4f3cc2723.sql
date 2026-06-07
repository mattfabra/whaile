
-- 1) audit_log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info',
  source text,
  ip_address text,
  user_agent text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_event_type ON public.audit_log(event_type);

GRANT SELECT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own audit log" ON public.audit_log;
CREATE POLICY "Users read own audit log"
  ON public.audit_log FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Inserts são feitos somente via service_role (edge functions). Nenhuma policy para INSERT em authenticated.

-- 2) consume_pending_operation: atomic confirm/cancel
CREATE OR REPLACE FUNCTION public.consume_pending_operation(
  p_operation_id uuid,
  p_action text
)
RETURNS TABLE(success boolean, new_status text, reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.pending_operations%ROWTYPE;
  v_target text;
BEGIN
  IF p_action NOT IN ('confirmed','cancelled') THEN
    RETURN QUERY SELECT false, NULL::text, 'invalid_action'::text;
    RETURN;
  END IF;

  SELECT * INTO v_row FROM public.pending_operations
  WHERE id = p_operation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::text, 'not_found'::text;
    RETURN;
  END IF;

  IF v_row.status <> 'pending' THEN
    RETURN QUERY SELECT false, v_row.status, 'already_consumed'::text;
    RETURN;
  END IF;

  IF v_row.expires_at < now() THEN
    UPDATE public.pending_operations
      SET status = 'expired', updated_at = now()
      WHERE id = p_operation_id;
    RETURN QUERY SELECT false, 'expired'::text, 'expired'::text;
    RETURN;
  END IF;

  UPDATE public.pending_operations
    SET status = p_action, updated_at = now()
    WHERE id = p_operation_id;

  RETURN QUERY SELECT true, p_action, NULL::text;
END;
$$;

GRANT EXECUTE ON FUNCTION public.consume_pending_operation(uuid, text) TO anon, authenticated, service_role;

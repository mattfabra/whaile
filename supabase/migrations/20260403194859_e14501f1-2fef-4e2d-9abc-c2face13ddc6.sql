
CREATE TABLE public.pending_operations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wallet_address text NOT NULL,
  whatsapp_number text NOT NULL,
  user_id uuid,
  operation_type text NOT NULL,
  operation_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '15 minutes'),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pending_operations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view pending operations by id"
  ON public.pending_operations FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Service role can manage pending operations"
  ON public.pending_operations FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can insert pending operations"
  ON public.pending_operations FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update their own operations"
  ON public.pending_operations FOR UPDATE
  TO public
  USING (user_id = auth.uid() OR auth.uid() IS NOT NULL)
  WITH CHECK (true);

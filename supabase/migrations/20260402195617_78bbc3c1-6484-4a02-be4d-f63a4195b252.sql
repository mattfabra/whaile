
-- Add whatsapp_number to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_number text;

-- Create whatsapp_messages table
CREATE TABLE public.whatsapp_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address text,
  phone text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'verification',
  sent_at timestamp with time zone NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'sent',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own messages" ON public.whatsapp_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage messages" ON public.whatsapp_messages FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Users can insert their own messages" ON public.whatsapp_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create conditional_orders table
CREATE TABLE public.conditional_orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address text NOT NULL,
  type text NOT NULL DEFAULT 'swap',
  from_token text,
  to_token text,
  amount numeric,
  amount_type text DEFAULT 'send',
  trigger_price numeric NOT NULL,
  trigger_token text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  whatsapp_notified boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.conditional_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own orders" ON public.conditional_orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own orders" ON public.conditional_orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own orders" ON public.conditional_orders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage orders" ON public.conditional_orders FOR ALL TO service_role USING (true) WITH CHECK (true);

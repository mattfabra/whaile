
-- Create conversation sessions table
CREATE TABLE public.conversation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create conversation messages table
CREATE TABLE public.conversation_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.conversation_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast message retrieval by session
CREATE INDEX idx_conversation_messages_session_created 
  ON public.conversation_messages(session_id, created_at);

-- Index for finding user sessions
CREATE INDEX idx_conversation_sessions_user 
  ON public.conversation_sessions(user_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.conversation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for conversation_sessions
CREATE POLICY "Users can view their own sessions"
  ON public.conversation_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
  ON public.conversation_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON public.conversation_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON public.conversation_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for conversation_messages (access via session ownership)
CREATE POLICY "Users can view messages in their sessions"
  ON public.conversation_messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.conversation_sessions 
    WHERE id = session_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can insert messages in their sessions"
  ON public.conversation_messages FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.conversation_sessions 
    WHERE id = session_id AND user_id = auth.uid()
  ));

-- Service role needs full access for edge function persistence
CREATE POLICY "Service role full access sessions"
  ON public.conversation_sessions FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role full access messages"
  ON public.conversation_messages FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Trigger for updated_at on sessions
CREATE TRIGGER update_conversation_sessions_updated_at
  BEFORE UPDATE ON public.conversation_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

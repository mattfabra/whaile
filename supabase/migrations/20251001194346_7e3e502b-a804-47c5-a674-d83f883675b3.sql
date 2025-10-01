-- Enable realtime for suspicious_activities table
ALTER TABLE public.suspicious_activities REPLICA IDENTITY FULL;

-- Notify supabase_realtime of table changes
ALTER PUBLICATION supabase_realtime ADD TABLE public.suspicious_activities;

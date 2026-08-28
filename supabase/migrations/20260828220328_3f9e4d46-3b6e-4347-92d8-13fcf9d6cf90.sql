select cron.schedule(
  'scheduled-investments-hourly',
  '5 * * * *',
  $$
  select net.http_post(
    url := 'https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/scheduled-investments',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc"}'::jsonb,
    body := '{"time": "now"}'::jsonb
  ) as request_id;
  $$
);
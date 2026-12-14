-- Agenda o private banker proativo a cada hora (a função limita 8h–21h BRT e 1/dia).
select cron.unschedule(jobid)
from cron.job
where jobname = 'banker-proactive-hourly';

select cron.schedule(
  'banker-proactive-hourly',
  '10 * * * *',
  $$
  SELECT net.http_post(
    url:='https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/banker-proactive',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc"}'::jsonb,
    body:='{}'::jsonb
  ) AS request_id;
  $$
);

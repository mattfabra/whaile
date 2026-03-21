

## Plan: Remove Duplicate Cron Job

### Current State
- **Job 1 (jobid=1)**: Correct. Full anon key, proper body with timestamp, schedule `0 2 * * *`
- **Job 2 (jobid=2)**: Duplicate. Truncated auth key, empty body. Must be removed.

### Action
Run this SQL directly via Supabase SQL Editor (not migration, as it contains project-specific data):

```sql
SELECT cron.unschedule(2);
```

This removes only the duplicate job (jobid=2), keeping the correct job (jobid=1) running daily at 02:00 UTC.

### Verification
After removal, confirm with:
```sql
SELECT jobid, jobname, schedule FROM cron.job;
```
Should return only 1 row (jobid=1).

### Summary
- The cron job IS already configured and working (job 1)
- Only the duplicate needs removal
- No code changes required


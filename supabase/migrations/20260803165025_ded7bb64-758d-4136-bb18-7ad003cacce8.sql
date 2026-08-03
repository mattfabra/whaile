DROP TABLE IF EXISTS public.kyc_verifications;
DROP TABLE IF EXISTS public.moonpay_webhook_events;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS kyc_status;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS kyc_level;

CREATE OR REPLACE FUNCTION public.prevent_sensitive_profile_updates()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF current_setting('role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF OLD.two_factor_enabled IS DISTINCT FROM NEW.two_factor_enabled
     OR OLD.email_verified IS DISTINCT FROM NEW.email_verified
     OR OLD.email IS DISTINCT FROM NEW.email
     OR OLD.auth_method IS DISTINCT FROM NEW.auth_method
     OR OLD.trusted_devices IS DISTINCT FROM NEW.trusted_devices
  THEN
    RAISE EXCEPTION 'Direct modification of sensitive profile fields is not allowed';
  END IF;

  RETURN NEW;
END;
$function$;

DROP FUNCTION IF EXISTS public.is_email_verified(uuid);
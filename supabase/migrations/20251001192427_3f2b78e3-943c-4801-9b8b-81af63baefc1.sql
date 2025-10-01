-- Add backup_codes column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'backup_codes'
  ) THEN
    ALTER TABLE public.profiles 
    ADD COLUMN backup_codes text[];
  END IF;
END $$;
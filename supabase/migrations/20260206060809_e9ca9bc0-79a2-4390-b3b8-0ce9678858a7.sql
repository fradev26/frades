-- Add unique constraint on system_settings.key for upsert functionality
ALTER TABLE public.system_settings
ADD CONSTRAINT system_settings_key_unique UNIQUE (key);
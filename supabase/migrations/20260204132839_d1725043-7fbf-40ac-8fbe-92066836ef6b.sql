-- Add access_token column to rides table for public ride management
ALTER TABLE public.rides 
ADD COLUMN IF NOT EXISTS access_token text UNIQUE;

-- Generate tokens for existing rides
UPDATE public.rides 
SET access_token = encode(gen_random_bytes(16), 'hex')
WHERE access_token IS NULL;

-- Set default value for new rides
ALTER TABLE public.rides 
ALTER COLUMN access_token SET DEFAULT encode(gen_random_bytes(16), 'hex');

-- Create index for fast token lookups
CREATE INDEX IF NOT EXISTS idx_rides_access_token ON public.rides(access_token);
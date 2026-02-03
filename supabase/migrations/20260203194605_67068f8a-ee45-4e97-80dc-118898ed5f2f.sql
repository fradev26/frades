-- Add new columns to rides table for booking wizard
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS booking_mode TEXT DEFAULT 'route';
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS hourly_duration INTEGER;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS stops JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS customer_email TEXT;

-- Add image_url column to vehicles table
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add hourly_rate to pricing_config for hourly bookings
ALTER TABLE public.pricing_config ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC DEFAULT 45.00;
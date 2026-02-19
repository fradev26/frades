
-- Drop the trigger that auto-updates corporate premium status
DROP TRIGGER IF EXISTS update_corporate_premium_on_ride_complete ON public.rides;

-- Drop the function
DROP FUNCTION IF EXISTS public.update_corporate_premium_status();

-- Drop the updated_at trigger on corporate_premium_status
DROP TRIGGER IF EXISTS update_corporate_premium_status_updated_at ON public.corporate_premium_status;

-- Drop the table
DROP TABLE IF EXISTS public.corporate_premium_status;

-- Remove the corporate_discount_applied column from rides
ALTER TABLE public.rides DROP COLUMN IF EXISTS corporate_discount_applied;

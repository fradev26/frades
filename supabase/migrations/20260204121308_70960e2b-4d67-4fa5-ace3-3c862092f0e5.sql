-- Drop the existing trigger first (correct name)
DROP TRIGGER IF EXISTS trigger_notify_customer_ride_status ON public.rides;

-- Drop the old function
DROP FUNCTION IF EXISTS public.notify_customer_ride_status();

-- Create a simpler version that only sends rating request on completion
-- (booking_confirmation is now sent by the stripe webhook after payment)
CREATE OR REPLACE FUNCTION public.notify_customer_ride_completed()
RETURNS TRIGGER AS $$
DECLARE
  function_url TEXT;
  anon_key TEXT;
BEGIN
  -- Set the edge function URL and anon key
  function_url := 'https://tvhemnuiphhjlzfvsbsz.supabase.co/functions/v1/send-customer-email';
  anon_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR2aGVtbnVpcGhoamx6ZnZzYnN6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNDM5MTgsImV4cCI6MjA4NTcxOTkxOH0.8Z0KjCX_8qDiWCHLy4hc1oopK39vgXyz3Qmq4wxtjdQ';
  
  -- Only send rating request email when ride is completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || anon_key
      ),
      body := jsonb_build_object(
        'type', 'rating_request',
        'ride_id', NEW.id::text
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create new trigger for rating request only
CREATE TRIGGER notify_ride_completed_trigger
  AFTER UPDATE ON public.rides
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_customer_ride_completed();
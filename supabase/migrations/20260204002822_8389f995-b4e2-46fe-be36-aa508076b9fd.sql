-- Enable pg_net extension for HTTP calls from database
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Create function to notify customer about ride status changes
CREATE OR REPLACE FUNCTION public.notify_customer_ride_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  email_type TEXT;
  function_url TEXT;
  anon_key TEXT;
BEGIN
  -- Set the edge function URL and anon key
  function_url := 'https://tvhemnuiphhjlzfvsbsz.supabase.co/functions/v1/send-customer-email';
  anon_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR2aGVtbnVpcGhoamx6ZnZzYnN6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNDM5MTgsImV4cCI6MjA4NTcxOTkxOH0.8Z0KjCX_8qDiWCHLy4hc1oopK39vgXyz3Qmq4wxtjdQ';
  
  -- Check for driver assignment (new driver assigned where there was none before)
  IF NEW.driver_id IS NOT NULL AND (OLD.driver_id IS NULL OR OLD.driver_id != NEW.driver_id) THEN
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || anon_key
      ),
      body := jsonb_build_object(
        'type', 'driver_assigned',
        'ride_id', NEW.id::text
      )
    );
  END IF;
  
  -- Check for status change to in_progress
  IF NEW.status = 'in_progress' AND (OLD.status IS NULL OR OLD.status != 'in_progress') THEN
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || anon_key
      ),
      body := jsonb_build_object(
        'type', 'ride_started',
        'ride_id', NEW.id::text
      )
    );
  END IF;
  
  -- Check for status change to completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || anon_key
      ),
      body := jsonb_build_object(
        'type', 'ride_completed',
        'ride_id', NEW.id::text
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for ride status changes
DROP TRIGGER IF EXISTS trigger_notify_customer_ride_status ON public.rides;
CREATE TRIGGER trigger_notify_customer_ride_status
  AFTER UPDATE ON public.rides
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_customer_ride_status();
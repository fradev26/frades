-- Update the notify_customer_ride_status function to also send rating_request email
CREATE OR REPLACE FUNCTION public.notify_customer_ride_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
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
    -- Send ride_completed email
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
    
    -- Also send rating_request email (separate email for rating)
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
$$;
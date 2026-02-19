
-- Function to auto-update corporate premium status when a business ride is completed
CREATE OR REPLACE FUNCTION public.update_corporate_premium_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_customer_id UUID;
  v_is_business BOOLEAN;
  v_month_start TIMESTAMPTZ;
  v_month_end TIMESTAMPTZ;
  v_ride_count INTEGER;
BEGIN
  -- Only process when ride becomes completed and is a business invoice ride
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') 
     AND NEW.payment_method = 'invoice' AND NEW.customer_id IS NOT NULL THEN
    
    v_customer_id := NEW.customer_id;
    
    -- Check if business account
    SELECT is_business_account INTO v_is_business
    FROM profiles WHERE id = v_customer_id;
    
    IF v_is_business IS NOT TRUE THEN
      RETURN NEW;
    END IF;
    
    -- Calculate current month range
    v_month_start := date_trunc('month', now());
    v_month_end := date_trunc('month', now()) + interval '1 month';
    
    -- Count completed business rides this month
    SELECT COUNT(*) INTO v_ride_count
    FROM rides
    WHERE customer_id = v_customer_id
      AND payment_method = 'invoice'
      AND status = 'completed'
      AND completed_at >= v_month_start
      AND completed_at < v_month_end;
    
    -- Upsert corporate_premium_status
    INSERT INTO corporate_premium_status (user_id, monthly_ride_count, is_premium, premium_since)
    VALUES (
      v_customer_id,
      v_ride_count,
      v_ride_count >= 8,
      CASE WHEN v_ride_count >= 8 THEN now() ELSE NULL END
    )
    ON CONFLICT (user_id) DO UPDATE SET
      monthly_ride_count = v_ride_count,
      is_premium = v_ride_count >= 8,
      premium_since = CASE 
        WHEN v_ride_count >= 8 AND corporate_premium_status.is_premium = false THEN now()
        WHEN v_ride_count >= 8 THEN corporate_premium_status.premium_since
        ELSE NULL 
      END,
      updated_at = now();
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER update_corporate_premium_on_ride_complete
AFTER UPDATE ON rides
FOR EACH ROW
EXECUTE FUNCTION update_corporate_premium_status();

-- Add unique constraint on user_id if not exists (needed for upsert)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'corporate_premium_status_user_id_key'
  ) THEN
    ALTER TABLE corporate_premium_status ADD CONSTRAINT corporate_premium_status_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- Create driver_availability table for weekly scheduling
CREATE TABLE public.driver_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES public.drivers(id) ON DELETE CASCADE NOT NULL,
  day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_recurring BOOLEAN DEFAULT true,
  specific_date DATE,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create revenue_daily table for performance (denormalized daily totals)
CREATE TABLE public.revenue_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  ride_count INTEGER DEFAULT 0,
  driver_breakdown JSONB DEFAULT '{}',
  payment_method_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on both tables
ALTER TABLE public.driver_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_daily ENABLE ROW LEVEL SECURITY;

-- RLS policies for driver_availability
CREATE POLICY "Admins can manage driver availability"
ON public.driver_availability
FOR ALL
USING (public.is_admin());

CREATE POLICY "Drivers can view own availability"
ON public.driver_availability
FOR SELECT
USING (driver_id = public.get_driver_id());

CREATE POLICY "Drivers can manage own availability"
ON public.driver_availability
FOR ALL
USING (driver_id = public.get_driver_id());

-- RLS policies for revenue_daily (admin only)
CREATE POLICY "Admins can manage revenue data"
ON public.revenue_daily
FOR ALL
USING (public.is_admin());

-- Create trigger to update updated_at on driver_availability
CREATE TRIGGER update_driver_availability_updated_at
BEFORE UPDATE ON public.driver_availability
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger to update updated_at on revenue_daily
CREATE TRIGGER update_revenue_daily_updated_at
BEFORE UPDATE ON public.revenue_daily
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to update revenue_daily when a ride is completed
CREATE OR REPLACE FUNCTION public.update_revenue_daily()
RETURNS TRIGGER AS $$
DECLARE
  ride_date DATE;
  driver_uuid UUID;
  ride_price DECIMAL(10,2);
  payment_type TEXT;
  current_driver_breakdown JSONB;
  current_payment_breakdown JSONB;
  driver_key TEXT;
BEGIN
  -- Only process when ride becomes completed
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    ride_date := DATE(NEW.completed_at);
    driver_uuid := NEW.driver_id;
    ride_price := COALESCE(NEW.price, 0);
    payment_type := COALESCE(NEW.payment_method::TEXT, 'unknown');
    driver_key := COALESCE(driver_uuid::TEXT, 'unassigned');
    
    -- Upsert into revenue_daily
    INSERT INTO public.revenue_daily (date, total_revenue, ride_count, driver_breakdown, payment_method_breakdown)
    VALUES (
      ride_date,
      ride_price,
      1,
      jsonb_build_object(driver_key, jsonb_build_object('revenue', ride_price, 'count', 1)),
      jsonb_build_object(payment_type, jsonb_build_object('revenue', ride_price, 'count', 1))
    )
    ON CONFLICT (date) DO UPDATE SET
      total_revenue = revenue_daily.total_revenue + ride_price,
      ride_count = revenue_daily.ride_count + 1,
      driver_breakdown = (
        SELECT jsonb_object_agg(
          key,
          CASE 
            WHEN key = driver_key THEN 
              jsonb_build_object(
                'revenue', COALESCE((value->>'revenue')::DECIMAL, 0) + ride_price,
                'count', COALESCE((value->>'count')::INTEGER, 0) + 1
              )
            ELSE value
          END
        )
        FROM jsonb_each(
          CASE 
            WHEN revenue_daily.driver_breakdown ? driver_key 
            THEN revenue_daily.driver_breakdown
            ELSE revenue_daily.driver_breakdown || jsonb_build_object(driver_key, jsonb_build_object('revenue', 0, 'count', 0))
          END
        )
      ),
      payment_method_breakdown = (
        SELECT jsonb_object_agg(
          key,
          CASE 
            WHEN key = payment_type THEN 
              jsonb_build_object(
                'revenue', COALESCE((value->>'revenue')::DECIMAL, 0) + ride_price,
                'count', COALESCE((value->>'count')::INTEGER, 0) + 1
              )
            ELSE value
          END
        )
        FROM jsonb_each(
          CASE 
            WHEN revenue_daily.payment_method_breakdown ? payment_type 
            THEN revenue_daily.payment_method_breakdown
            ELSE revenue_daily.payment_method_breakdown || jsonb_build_object(payment_type, jsonb_build_object('revenue', 0, 'count', 0))
          END
        )
      ),
      updated_at = now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for revenue_daily updates
CREATE TRIGGER update_revenue_daily_on_ride_complete
AFTER INSERT OR UPDATE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.update_revenue_daily();

-- Add index for performance on driver_availability lookups
CREATE INDEX idx_driver_availability_driver_day ON public.driver_availability(driver_id, day_of_week);
CREATE INDEX idx_driver_availability_specific_date ON public.driver_availability(specific_date) WHERE specific_date IS NOT NULL;
CREATE INDEX idx_revenue_daily_date ON public.revenue_daily(date DESC);
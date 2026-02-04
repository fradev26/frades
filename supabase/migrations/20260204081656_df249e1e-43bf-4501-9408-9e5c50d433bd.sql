-- Create ride_ratings table
CREATE TABLE public.ride_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL,
  driver_id uuid REFERENCES public.drivers(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(ride_id)
);

-- Enable RLS
ALTER TABLE public.ride_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Customers can view own ratings"
ON public.ride_ratings
FOR SELECT
USING (customer_id = auth.uid());

CREATE POLICY "Customers can create own ratings"
ON public.ride_ratings
FOR INSERT
WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Admins can view all ratings"
ON public.ride_ratings
FOR SELECT
USING (is_admin());

CREATE POLICY "Admins can manage all ratings"
ON public.ride_ratings
FOR ALL
USING (is_admin());

CREATE POLICY "Drivers can view ratings for their rides"
ON public.ride_ratings
FOR SELECT
USING (driver_id = get_driver_id());

-- Function to update driver average rating
CREATE OR REPLACE FUNCTION public.update_driver_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  avg_rating numeric;
  total_count integer;
BEGIN
  IF NEW.driver_id IS NOT NULL THEN
    -- Calculate new average rating for the driver
    SELECT AVG(rating)::numeric(3,2), COUNT(*)
    INTO avg_rating, total_count
    FROM public.ride_ratings
    WHERE driver_id = NEW.driver_id;
    
    -- Update the driver's rating
    UPDATE public.drivers
    SET rating = avg_rating
    WHERE id = NEW.driver_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to update driver rating on new rating
CREATE TRIGGER update_driver_rating_trigger
AFTER INSERT ON public.ride_ratings
FOR EACH ROW
EXECUTE FUNCTION public.update_driver_rating();

-- Index for faster lookups
CREATE INDEX idx_ride_ratings_customer_id ON public.ride_ratings(customer_id);
CREATE INDEX idx_ride_ratings_driver_id ON public.ride_ratings(driver_id);
CREATE INDEX idx_ride_ratings_ride_id ON public.ride_ratings(ride_id);
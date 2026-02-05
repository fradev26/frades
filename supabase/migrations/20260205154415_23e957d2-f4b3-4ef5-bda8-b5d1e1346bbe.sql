-- Add flight_number column to rides table for flight tracking
ALTER TABLE public.rides
ADD COLUMN flight_number TEXT DEFAULT NULL;

-- Add flight tracking status columns
ALTER TABLE public.rides
ADD COLUMN flight_status TEXT DEFAULT NULL,
ADD COLUMN flight_arrival_scheduled TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN flight_arrival_estimated TIMESTAMP WITH TIME ZONE DEFAULT NULL,
ADD COLUMN flight_delay_minutes INTEGER DEFAULT NULL,
ADD COLUMN flight_last_checked TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add index for efficient flight tracking queries
CREATE INDEX idx_rides_flight_number ON public.rides(flight_number) WHERE flight_number IS NOT NULL;

-- Comment for documentation
COMMENT ON COLUMN public.rides.flight_number IS 'Flight number for airport transfers (e.g., SN3245)';
COMMENT ON COLUMN public.rides.flight_status IS 'Current flight status from tracking API (scheduled, active, landed, cancelled, etc.)';
COMMENT ON COLUMN public.rides.flight_arrival_scheduled IS 'Scheduled arrival time of the flight';
COMMENT ON COLUMN public.rides.flight_arrival_estimated IS 'Estimated arrival time (updated with delays)';
COMMENT ON COLUMN public.rides.flight_delay_minutes IS 'Current delay in minutes (null if on time)';
COMMENT ON COLUMN public.rides.flight_last_checked IS 'Timestamp of last flight status check';
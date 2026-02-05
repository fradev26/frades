-- Add real-time driver location columns
ALTER TABLE drivers
ADD COLUMN IF NOT EXISTS current_lat numeric,
ADD COLUMN IF NOT EXISTS current_lng numeric,
ADD COLUMN IF NOT EXISTS last_location_update timestamp with time zone;

-- Add index for location queries
CREATE INDEX IF NOT EXISTS idx_drivers_location ON drivers(current_lat, current_lng) WHERE current_lat IS NOT NULL;

-- Add waiting time threshold notification setting to pricing_config
ALTER TABLE pricing_config
ADD COLUMN IF NOT EXISTS waiting_notification_threshold integer DEFAULT 5;

COMMENT ON COLUMN drivers.current_lat IS 'Current driver latitude from GPS';
COMMENT ON COLUMN drivers.current_lng IS 'Current driver longitude from GPS';
COMMENT ON COLUMN drivers.last_location_update IS 'Timestamp of last GPS location update';
COMMENT ON COLUMN pricing_config.waiting_notification_threshold IS 'Minutes before free waiting ends to send notification';
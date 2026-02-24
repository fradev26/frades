
-- 1. Unique partial index on calendar_entries.ride_id (only for non-null values)
CREATE UNIQUE INDEX IF NOT EXISTS idx_calendar_entries_ride_id_unique 
ON public.calendar_entries (ride_id) 
WHERE ride_id IS NOT NULL;

-- 2. Create the sync function
CREATE OR REPLACE FUNCTION public.sync_calendar_entry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  buffer_min INTEGER := 15;
  duration_min INTEGER;
  start_ts TIMESTAMPTZ;
  end_ts TIMESTAMPTZ;
BEGIN
  -- Bij DELETE: verwijder calendar entry
  IF TG_OP = 'DELETE' THEN
    DELETE FROM calendar_entries WHERE ride_id = OLD.id;
    RETURN OLD;
  END IF;

  -- Bij annulering: verwijder entry
  IF NEW.status IN ('cancelled', 'no_show') THEN
    DELETE FROM calendar_entries WHERE ride_id = NEW.id;
    RETURN NEW;
  END IF;

  -- Geen vehicle_id = geen calendar entry
  IF NEW.vehicle_id IS NULL THEN
    DELETE FROM calendar_entries WHERE ride_id = NEW.id;
    RETURN NEW;
  END IF;

  -- Bereken tijden
  duration_min := COALESCE(NEW.estimated_duration_minutes, 60);
  start_ts := NEW.pickup_time;
  end_ts := start_ts + (duration_min + buffer_min) * INTERVAL '1 minute';

  -- Upsert calendar entry
  INSERT INTO calendar_entries (ride_id, vehicle_id, start_time, end_time, buffer_minutes, entry_type, notes)
  VALUES (
    NEW.id,
    NEW.vehicle_id,
    start_ts,
    end_ts,
    buffer_min,
    'ride',
    NEW.pickup_location || ' -> ' || NEW.dropoff_location
  )
  ON CONFLICT (ride_id) WHERE ride_id IS NOT NULL
  DO UPDATE SET
    vehicle_id = EXCLUDED.vehicle_id,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    notes = EXCLUDED.notes;

  RETURN NEW;
END;
$$;

-- 3. Create the trigger
DROP TRIGGER IF EXISTS trg_sync_calendar_entry ON public.rides;
CREATE TRIGGER trg_sync_calendar_entry
AFTER INSERT OR UPDATE OR DELETE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.sync_calendar_entry();

-- 4. Backfill: create calendar entries for existing rides with vehicle_id
INSERT INTO calendar_entries (ride_id, vehicle_id, start_time, end_time, buffer_minutes, entry_type, notes)
SELECT 
  r.id,
  r.vehicle_id,
  r.pickup_time,
  r.pickup_time + (COALESCE(r.estimated_duration_minutes, 60) + 15) * INTERVAL '1 minute',
  15,
  'ride',
  r.pickup_location || ' -> ' || r.dropoff_location
FROM rides r
WHERE r.vehicle_id IS NOT NULL
  AND r.status NOT IN ('cancelled')
  AND NOT EXISTS (SELECT 1 FROM calendar_entries ce WHERE ce.ride_id = r.id)
ON CONFLICT (ride_id) WHERE ride_id IS NOT NULL DO NOTHING;

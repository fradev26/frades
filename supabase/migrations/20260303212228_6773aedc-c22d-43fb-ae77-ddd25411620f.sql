
CREATE OR REPLACE FUNCTION sync_calendar_entry()
RETURNS TRIGGER AS $$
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
  IF NEW.status = 'cancelled'::ride_status THEN
    DELETE FROM calendar_entries WHERE ride_id = NEW.id;
    RETURN NEW;
  END IF;

  -- Geen vehicle_id = geen calendar entry
  IF NEW.vehicle_id IS NULL THEN
    DELETE FROM calendar_entries WHERE ride_id = NEW.id;
    RETURN NEW;
  END IF;

  -- Bereken tijden: neem het maximum van geschatte rijtijd en geboekte uren
  duration_min := GREATEST(
    COALESCE(NEW.estimated_duration_minutes, 60),
    CASE WHEN NEW.booking_mode = 'hourly' AND NEW.hourly_duration IS NOT NULL
         THEN NEW.hourly_duration * 60
         ELSE 0
    END
  );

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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

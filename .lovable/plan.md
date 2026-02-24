
# Calendar Entries actief gebruiken voor alle boekingen

## Overzicht
Momenteel wordt de `calendar_entries` tabel alleen gevuld bij zakelijke ritten (`create-business-ride`). Reguliere boekingen (direct, Stripe, demo) en handmatige wagentoewijzingen via de admin creeren geen kalenderblokkeringen. Dit plan zorgt ervoor dat **elke rit** een `calendar_entry` krijgt.

## Aanpak

### 1. Database trigger: automatisch calendar_entry bij nieuwe/gewijzigde rit
In plaats van elke edge function apart aan te passen, maken we een **database trigger** op de `rides` tabel die automatisch een `calendar_entry` aanmaakt of bijwerkt wanneer:
- Een rit wordt aangemaakt met een `vehicle_id`
- Een `vehicle_id` wordt toegewezen aan een bestaande rit
- Een rit wordt geannuleerd (verwijdert de entry)

Dit vangt alle flows in een keer op: `create-direct-ride`, `create-ride-payment-intent`, `create-demo-ride`, `stripe-webhook`, `AssignVehicleDialog` en toekomstige flows.

### 2. Bestaande ritten synchroniseren
Een eenmalige SQL-operatie vult `calendar_entries` voor alle bestaande ritten die een `vehicle_id` hebben maar nog geen entry.

### 3. Admin kalender: calendar_entries gebruiken voor weergave
De `AdminCalendar` en conflictdetectie kunnen optioneel de `calendar_entries` raadplegen, maar de huidige aanpak (rides direct ophalen) werkt ook goed. De trigger zorgt dat de data altijd in sync is.

## Technische details

### Migratie: trigger `sync_calendar_entry`

```sql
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
  -- Bij DELETE of annulering: verwijder calendar entry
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
    -- Als er een oude entry was (vehicle verwijderd), delete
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
  ON CONFLICT (ride_id) -- vereist unique constraint
  DO UPDATE SET
    vehicle_id = EXCLUDED.vehicle_id,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    notes = EXCLUDED.notes;

  RETURN NEW;
END;
$$;
```

Hiervoor is een **unique constraint** op `calendar_entries.ride_id` nodig (nullable, dus alleen voor niet-null waarden).

### Migratie: unique index + trigger + backfill

1. Unique index op `ride_id` (partial, WHERE ride_id IS NOT NULL)
2. Trigger op `rides` tabel (AFTER INSERT OR UPDATE OR DELETE)
3. Backfill: insert entries voor bestaande ritten met vehicle_id

### Bestanden die wijzigen

1. **Nieuwe migratie** -- de trigger + index + backfill (alles in 1 migratie)
2. **`supabase/functions/create-business-ride/index.ts`** -- de handmatige calendar_entries insert (regels 199-223) kan verwijderd worden, want de trigger doet dit nu automatisch. Dit voorkomt dubbele entries.

### Wat er NIET wijzigt
- `create-direct-ride` -- geen aanpassing nodig, trigger vangt het
- `create-ride-payment-intent` -- idem
- `create-demo-ride` -- idem  
- `stripe-webhook` -- idem
- `AssignVehicleDialog` -- idem (update `rides.vehicle_id`, trigger maakt entry)
- `AdminCalendar.tsx` -- blijft werken zoals nu (leest rides direct)
- `useConflictDetection.ts` -- blijft werken zoals nu

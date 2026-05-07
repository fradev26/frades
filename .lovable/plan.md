# Remove shift-based restrictions from driver workflow

Goal: every driver can always see, accept, manage, edit and receive realtime updates for rides on their assigned vehicle, regardless of `driver_availability` (shift) state. Shifts stay in the DB and UI as **informational** (planning, suggestions, "next shift" widget), but never gate dispatch, assignment, notifications or realtime.

Admin/role permissions and RLS stay untouched.

## Changes

### 1. Driver app — show all rides for assigned vehicle
**`src/hooks/useDriverRides.ts`**
- Remove the `driverAvailability` query and the `isRideInDriverAvailability` filter.
- Query rides purely by `vehicle_id` + date window + status.
- Keep `isRideInDriverAvailability` exported as a no-op/util only if still imported elsewhere — otherwise delete and update imports.

**`src/hooks/useDriverRidesForWeek.ts`**
- Remove the availability fetch + `isRideInDriverAvailability` filter. Return all rides for the vehicle in the week.

**`src/components/driver/WeekPreviewChart.tsx`**
- Drop any "outside shift" hiding/greying that blocks interaction; if shift bands are shown, mark them visually only (no disabled state on rides).

### 2. Auto-assignment / dispatch — shifts no longer required
**`supabase/functions/_shared/booking-helpers.ts`**
- `findAvailableDriver`: drop the `driver_availability` lookup. Return any driver assigned to the vehicle (excluding `offline`) once vehicle calendar conflict check passes.
- `findBestVehicleAndDriver`: remove the schedule-availability scoring branch (`+20` / `-50`). Keep proximity, workload, rating, seats, calendar conflict.

**`supabase/functions/optimize-assignment/index.ts`**
- Remove the "Beschikbaar op dit tijdstip / Niet beschikbaar" scoring (the `+20 / -50 / +5`) and the `availability` query. Replace with a neutral note ("Rooster informatief") so admin UI still works but it never makes a driver unsuitable.

**`supabase/functions/create-demo-ride/index.ts`** and **`supabase/functions/stripe-webhook/index.ts`**
- Drop the `driver_availability` filtering when picking a driver; pick from drivers on the vehicle that have no calendar conflict.

### 3. Admin reassignment
**`src/hooks/useRideReassignment.ts`**
- Keep the helper that *detects* rides falling outside new shifts (used by the availability editor warning UI), but ensure it only produces warnings — never auto-cancels or blocks assignment. Confirm no caller treats its result as a hard block; if it does, change to soft warning.

### 4. Available-vehicles picker (booking)
**`src/hooks/useAvailableVehiclesWithDrivers.ts`**
- Stop using `driver_availability` to mark a vehicle unavailable. A vehicle is available if: status `available`, has ≥1 non-offline driver, and no calendar conflict in the time window.

### 5. Informational surfaces (keep, do not gate)
- `src/hooks/useNextDriverShift.ts`, `src/lib/shiftDetection.ts`, `src/components/admin/availability/*`, `src/components/admin/VehicleAvailabilityGrid.tsx`, `src/pages/admin/AdminAvailability.tsx`, `useDriverAvailability.ts`, `useVehicleAvailability.ts` → **unchanged**. These remain for planning/visualisation.

### 6. Realtime & notifications
- No code currently filters realtime channels or notification inserts by shift; after the hook changes above, realtime subscriptions in driver app will naturally surface every ride for the vehicle. No additional changes expected — verify by grep on `driver_availability` after edits.

## Out of scope
- DB schema for `driver_availability` (kept as-is).
- RLS policies (kept as-is — already permit drivers to see all rides on their vehicle).
- Admin planning/suggestion UI (stays informational).

## Verification
- `rg "driver_availability|isRideInDriverAvailability"` should only return: admin availability pages, `useDriverAvailability`, `useVehicleAvailability`, `useNextDriverShift`, shift detection lib, and the soft-warning helper in `useRideReassignment`.
- Manual: a driver with no shift configured still sees today's + upcoming rides for their vehicle and can accept/start/complete them.

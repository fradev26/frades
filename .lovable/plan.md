

## Plan: 1-Hour Bookings and "Own Vehicle" Option

### What will change

**1. Allow 1-hour hourly bookings**
Currently the minimum is 2 hours. We will change this to 1 hour in three places:
- The hourly duration dropdown (add "1" to the list)
- The validation logic in BookingContext (change `>= 2` to `>= 1`)
- The initial state default stays at 2 (reasonable default)

**2. "Own Vehicle" option for hourly bookings**
In hourly mode, customers can choose to use their own car. In this case they only pay for the chauffeur, not the vehicle. This option will:
- Appear as an extra card in the vehicle selection step (only in hourly mode)
- Use a special ID like `"own-vehicle"` so no real vehicle is selected
- Calculate the price as chauffeur-only (e.g. a lower hourly rate from `pricing_config.hourly_rate` which is currently 45 EUR, vs the full 150 EUR/hour)
- Show a distinct visual (car icon with "Your own vehicle" label)

### Technical Details

**Files to modify:**

1. **`src/components/booking/BookingContext.tsx`**
   - Change `hourlyDuration >= 2` to `>= 1` in both `canProceedToStep2` and `nextStep`

2. **`src/components/booking/steps/RouteTimeStep.tsx`** (line 439)
   - Add `1` to the hourly duration options array: `[1, 2, 3, 4, ...]`

3. **`src/components/booking/steps/VehicleStep.tsx`**
   - Add an "Own Vehicle" card at the top of the vehicle list (only when `mode === "hourly"`)
   - When selected, set `selectedVehicleId` to `"own-vehicle"`
   - Recalculate the price: use `pricing_config.hourly_rate` (45 EUR/h) instead of 150 EUR/h

4. **`src/lib/pricing.ts`**
   - Update `calculateHourlyPrice` to accept an optional `isOwnVehicle` parameter
   - When `isOwnVehicle` is true, use the `pricing.hourly_rate` (chauffeur-only rate) instead of the fixed 150 EUR

5. **`src/components/booking/BookingContext.tsx`**
   - Add `isOwnVehicle` boolean to state and a setter
   - Pass it through the context

6. **i18n files** (all 4 languages)
   - Add translation keys: `ownVehicle`, `ownVehicleDesc`, `chauffeurOnly`

7. **Edge functions** (`create-ride-payment-intent`, `create-direct-ride`, etc.)
   - The `vehicle_id` will be null when "own vehicle" is selected; the ride record will store `vehicle_id: null` and a note/flag indicating own vehicle




## Quick Book Ride Form Upgrade

### Changes

**1. Add shortcut buttons for pickup address (`QuickBookRideSheet.tsx`)**

Below each address autocomplete field, add a row of small chip-buttons:

- **Pickup field**: 
  - 📍 "Mijn locatie" — uses `navigator.geolocation.getCurrentPosition()` to get GPS coords, then reverse-geocodes via MapKit to get a readable address. Sets pickup address + lat/lng.
  - 🏢 One button per active hub (from `useActiveHubLocations`) — clicking sets the hub's name as address and its lat/lng as coordinates.

- **Dropoff field**:
  - Same buttons available (Mijn locatie + Hub locations), since a driver might want to drop off at a hub or their current location.

**2. Implementation details**

- Import `useActiveHubLocations` from `@/hooks/useHubLocations`
- Add a `reverseGeocode` helper that uses MapKit's `Geocoder` to convert lat/lng to a street address
- Add a `handleUseMyLocation` function that calls `getCurrentPosition`, reverse-geocodes, and sets the address + coords for the target field (pickup or dropoff)
- Add a `handleUseHub` function that sets the hub name/address and lat/lng for the target field
- Render compact `Button` chips (`variant="outline"`, `size="sm"`) with `Navigation` and `MapPin` icons below each AddressAutocomplete

**3. Remove StreetRideMeter from DayPlanningTab (`DayPlanningTab.tsx`)**

- Remove the import of `StreetRideMeter`
- Remove the line `{hasVehicle && <StreetRideMeter />}`

### Files to modify

| File | Change |
|------|--------|
| `src/components/driver/QuickBookRideSheet.tsx` | Add hub locations hook, GPS + reverse geocode logic, shortcut chip buttons below both address fields |
| `src/components/driver/tabs/DayPlanningTab.tsx` | Remove StreetRideMeter import and rendering |


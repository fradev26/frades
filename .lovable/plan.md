## Probleem

De huidige `useWaybillRide` filtert op `vehicle_id` van de chauffeur. Meerdere chauffeurs kunnen hetzelfde voertuig delen, waardoor chauffeur A de rit van chauffeur B in zijn ritstaat kan zien. Dat moet strikt per ingelogde chauffeur.

## Aanpassingen

### 1. `src/hooks/useWaybillRide.ts` — filter op `driver_id` + sessie-isolatie

- Vervang de `vehicle_id`-filter door `driver_id = currentDriver.id` in beide queries (actieve rit + fallback voltooide rit).
- Voeg de auth `user.id` toe aan de `queryKey` zodat React Query bij accountwissel niet de cache van de vorige gebruiker hergebruikt: `["waybill-ride", userId, driverId]`.
- Realtime channel: filter op `driver_id=eq.${driverId}` in plaats van `vehicle_id`, en neem `driverId` op in de channelnaam.
- `enabled: !!driverId && !!userId` zodat de query niet draait zonder geldige sessie.
- Behoud `maybeSingle()` + `PGRST116`-handling en de bestaande `refetchInterval`.

### 2. `src/pages/Chauffeur.tsx` — cache resetten bij uitloggen

- In `handleSignOut`: roep `queryClient.clear()` (of gericht `removeQueries({ queryKey: ["waybill-ride"] })` + andere driver-scoped keys) aan vóór `signOut()`, zodat na een accountwissel geen oude data zichtbaar is voor een eventuele volgende gebruiker op hetzelfde toestel.

### 3. Lege status

- Het bestaande `t("waybill.noRide", "Nog geen ritten beschikbaar")` komt al overeen met de gevraagde melding — niets te wijzigen, alleen verifiëren.

## Niet wijzigen

- Geen RLS-policies aanpassen; de bestaande policies op `rides` blijven leidend. De client-side filter is een extra correctheidslaag, niet de beveiliging.
- Geen UI-/layoutwijzigingen aan `WaybillTab.tsx`.
- Geen wijzigingen aan andere hooks.

## Acceptatiecheck

- Chauffeur A en B met hetzelfde voertuig zien elk uitsluitend hun eigen rit.
- Na uitloggen + inloggen als andere gebruiker is geen oude ritdata zichtbaar (cache is geleegd, queryKey bevat `user.id`).
- Realtime-events van ritten van andere chauffeurs triggeren geen refetch.

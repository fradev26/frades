
# Ritstaat (Waybill) toevoegen aan chauffeursapp

Een nieuw onderdeel in de chauffeursapp dat altijd de **actieve rit** toont, en bij afwezigheid automatisch terugvalt op de **meest recente voltooide rit**. De layout volgt exact de geüploade screenshot (Uber-style waybill: FRADES-titel + secties met label/value-rijen).

## Toegang

Nieuwe tab toevoegen aan `DriverBottomNav` (`src/components/driver/DriverBottomNav.tsx`) genaamd **Ritstaat** (icoon: `FileText` of `ClipboardList`), zodat het 5 tabs worden: Dag / Week / Ritstaat / Verdiensten / Profiel.

Alternatief indien 5 tabs te druk: vervang "Week" door submenu — maar standaard houden we 5 tabs.

## Nieuwe bestanden

1. **`src/hooks/useWaybillRide.ts`**
   - Haalt actieve rit op (`status = in_progress`) voor `vehicle_id` van huidige chauffeur.
   - Fallback: meest recente `completed` rit (order by `completed_at desc limit 1`).
   - Joint `vehicles` (license_plate, brand, model, capacity) en `drivers → profiles` (full_name).
   - Realtime subscription op `rides` tabel gefilterd op `vehicle_id` → invalidatie bij status-wijziging.
   - `refetchInterval: 15000` als backup.

2. **`src/components/driver/tabs/WaybillTab.tsx`**
   - Hergebruikt patroon van bestaande tabs.
   - Render layout volgens screenshot:
     - Groot **FRADES** logo/titel bovenaan
     - Card **TRIP INFORMATION** → Fare
     - Card **Trip** → Trip #, Time, Passenger Name, From, To, Status, Distance, Duration, Payment Method, Notes
     - Card **Driver** → Name, License Plate #, Passenger Capacity
   - Label-links / value-rechts grid (`grid-cols-[140px_1fr]`), gestippelde onderlijn per rij.
   - Status badge in semantische tokens (volgt `style/status-labels` memory: `bg-foreground text-background`).
   - Live indicator (groene pulse-dot + "LIVE") wanneer status = `in_progress`.
   - Placeholder `—` voor ontbrekende velden.
   - Lege state ("Nog geen ritten") wanneer hook geen rit teruggeeft.

## Wijzigingen bestaande bestanden

- **`src/components/driver/DriverBottomNav.tsx`**: extra tab `waybill`.
- **`src/pages/Chauffeur.tsx`**: extra `DriverTab` type + render `<WaybillTab />`.
- **i18n** (`src/i18n/locales/{nl,en,fr,de}/driver.json`): keys voor `waybill.*` (title, fare, trip, tripNumber, time, passengerName, from, to, driverName, licensePlate, capacity, vehicle, status, distance, duration, paymentMethod, notes, live, noRide).

## Data & performance

- Eén lichte query (`select` enkel benodigde velden), realtime channel scoped op vehicle_id → minimale belasting.
- Gebruik `formatLocalISOString`-equivalent uit `date-fns` met Brussels locale voor datum/tijd (`dd/MM/yy HH:mm:ss zzz`).
- Geen aanpassingen aan business logic, pricing of database schema.

## Visueel

- Volgt bestaande design system: `Card`, semantische tokens, geen hardcoded kleuren.
- Mobile-first, `px-4 py-4` binnen bestaande container, `pb-safe`-respect via bestaande layout.

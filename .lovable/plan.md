## Doel
Voeg in de Chiron-faalmeldingsmail een directe "Retry nu" knop toe die de admin naar het Chiron-statuspanel brengt en automatisch de retry uitvoert voor exact die `ride_id` + `event_type`.

## Wijzigingen

### 1. `supabase/functions/send-chiron-ride/index.ts`
- Vervang de bestaande "Open Chiron status panel" CTA in `sendFailureAlert` door twee knoppen:
  - **Primair**: "Opnieuw versturen" → `https://frades.be/admin/ritten?chiron_retry=<ride_id>&chiron_event=<vertrek|aankomst>`
  - **Secundair**: "Open status panel" → `https://frades.be/admin/ritten`
- URL-encode parameters.

### 2. `src/components/admin/ChironStatusPanel.tsx`
- Lees op mount `searchParams` (`chiron_retry`, `chiron_event`) via `useSearchParams`.
- Als beide aanwezig zijn:
  1. Wacht tot de eerste `load()` klaar is.
  2. Roep `retry(ride_id, event_type)` automatisch aan.
  3. Scroll het paneel in beeld (`scrollIntoView`).
  4. Verwijder de query params uit de URL (`setSearchParams({})`) om dubbele triggers te voorkomen bij refresh.
- Toon een toast "Automatische retry vanuit e-mail gestart…" zodat de admin context heeft.
- Markeer de bijbehorende rij visueel (bv. `ring-2 ring-primary` op de `<tr>`) gedurende een paar seconden via een `highlightedKey` state.

## Veiligheid / edge cases
- Auto-retry vereist dat de admin reeds is ingelogd (route zit achter `AdminLayout`/admin guard) — geen extra auth nodig.
- Validate event_type tegen `["vertrek","aankomst"]` voordat retry getriggerd wordt.
- Voorkom loops: clear params direct vóór de retry call.

## Niet in scope
- Geen wijzigingen aan DB, RLS of secrets.
- Geen aparte "1-click retry zonder UI" endpoint (vereist token-auth in publieke link — overkill voor intern gebruik).



## Kritische Analyse: Kalender-blokkering bij Boekingen

### Gevonden Problemen

**1. `hourly_duration` wordt NIET meegenomen in blokkering (KRITISCH)**
De `sync_calendar_entry` trigger berekent: `duration_min := COALESCE(NEW.estimated_duration_minutes, 60)`. Bij een uurboekingen van bijv. 4 uur wordt `hourly_duration=4` opgeslagen, maar als `estimated_duration_minutes` leeg of laag is, blokkeert de agenda veel te weinig tijd. De frontend stuurt `estimatedDurationMinutes` uit de routeberekening (rijtijd A→B), niet de geboekte uren.

**2. `optimize-assignment` checkt NIET de `calendar_entries` tabel**
De edge function berekent conflicten zelf op basis van ruwe rides-data in plaats van de `calendar_entries` (de "source of truth"). Dit kan leiden tot inconsistenties — bijv. handmatig toegevoegde blokkeringen worden genegeerd.

**3. `findAvailableDriver` (in `create-ride-payment-intent` en `create-direct-ride`) checkt GEEN conflicten**
Beide edge functions zoeken een chauffeur op basis van beschikbaarheidsrooster, maar controleren niet of het voertuig/chauffeur al een overlappende rit heeft. Twee ritten op hetzelfde moment voor hetzelfde voertuig zijn mogelijk.

**4. Dubbele code**
`findAvailableDriver` staat bijna identiek gekopieerd in `create-ride-payment-intent` en `create-direct-ride`. Onderhoudslast en risico op divergentie.

---

### Plan van Aanpak (4 wijzigingen)

#### Stap 1: Fix `sync_calendar_entry` — Hourly mode meenemen
Database migratie: pas de trigger-functie aan zodat bij `booking_mode = 'hourly'` de duur wordt berekend als `MAX(estimated_duration_minutes, hourly_duration * 60)`.

```sql
duration_min := GREATEST(
  COALESCE(NEW.estimated_duration_minutes, 60),
  CASE WHEN NEW.booking_mode = 'hourly' AND NEW.hourly_duration IS NOT NULL
       THEN NEW.hourly_duration * 60
       ELSE 0
  END
);
```

#### Stap 2: Voeg conflict-check toe aan `findAvailableDriver`
In zowel `create-ride-payment-intent` als `create-direct-ride`: na het bepalen van beschikbare chauffeurs, query `calendar_entries` voor het geselecteerde voertuig om te checken of het tijdslot (pickup_time → pickup_time + duur + buffer) vrij is. Sla chauffeurs over als het voertuig een conflict heeft.

#### Stap 3: Refactor gedeelde logica naar helper
Verplaats `findAvailableDriver` en `ensureUserExists` naar een gedeeld bestand `supabase/functions/_shared/booking-helpers.ts` dat door alle drie de booking-functions wordt geïmporteerd. Dit elimineert duplicatie.

#### Stap 4: Laat `optimize-assignment` `calendar_entries` gebruiken
Vervang de handmatige conflict-berekening in `optimize-assignment` door een query op `calendar_entries` (de source of truth). Dit zorgt voor consistentie met handmatig geblokkeerde slots en de trigger-output.

---

### Impactanalyse
- **Stap 1**: Voorkomt dat hourly-boekingen (4-8 uur) slechts 30-60 min blokkeren
- **Stap 2**: Voorkomt dubbele boekingen op hetzelfde voertuig/tijdstip
- **Stap 3**: Vermindert code-duplicatie van ~170 regels naar 1 import
- **Stap 4**: Eén bron van waarheid voor alle conflictdetectie


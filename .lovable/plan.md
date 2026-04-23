

## Reconstructie van verwijderde April-ritten uit `revenue_daily`

### Aanpak
Voor elke dag in april 2026 met verwijderde ritten in `revenue_daily`, maak ik per chauffeur per betaalmethode één samengestelde rit aan in `rides`. Pickup_time = 12:00 op die dag. Status = `completed`. Locaties = "Gereconstrueerd (testdata)".

Belangrijk: de `update_revenue_daily` trigger draait bij INSERT met status='completed' en zou de bedragen verdubbelen. Daarom **eerst de revenue_daily rijen voor april verwijderen**, dan de ritten inserten zodat de trigger ze opnieuw correct opbouwt.

### Te reconstrueren ritten (april 2026)

| Datum | Chauffeur | Betaalmethode | Bedrag |
|---|---|---|---|
| 2026-04-02 | a0c16ea6… | cash | €5,18 |
| 2026-04-04 | 3470dc4c… | cash | €14,82 |
| 2026-04-10 | 3470dc4c… | cash | bedrag uit breakdown |
| 2026-04-10 | a0c16ea6… | cash/stripe | bedrag uit breakdown |
| 2026-04-10 | unassigned (×2) | cash/stripe | bedrag uit breakdown |
| 2026-04-14 | 0948103b… | stripe | €25,00 |
| 2026-04-15 | 3470dc4c… | cash | €13,00 |
| 2026-04-15 | 3470dc4c… | stripe | €20,00 |
| 2026-04-16 | a0c16ea6… | cash | €20,00 |
| 2026-04-17 | 3470dc4c… | cash/stripe | 3×€50 verdeeld |
| 2026-04-17 | unassigned | cash/stripe | €1,00 |

Februari-ritten blijven onaangeroerd zoals gevraagd.

### Stappen

1. **Lees exacte breakdown** van alle april-rijen in `revenue_daily` (per chauffeur/payment_method splitsing).
2. **Verwijder revenue_daily** rijen voor 2026-04-01 t/m 2026-04-30 (migratie, want DELETE).
3. **Insert reconstructie-ritten** in `rides` (insert tool):
   - `pickup_location` = "Gereconstrueerd (testdata)"
   - `dropoff_location` = "Gereconstrueerd (testdata)"
   - `pickup_time` = `<datum> 12:00:00+02`
   - `completed_at` = `<datum> 12:30:00+02`
   - `status` = 'completed'
   - `driver_id` = uit breakdown (NULL voor unassigned)
   - `payment_method` = uit breakdown
   - `price` = uit breakdown
   - `notes` = "Gereconstrueerd uit revenue_daily — origineel verwijderd"
   - `ride_type` = 'standard'
4. De `update_revenue_daily` trigger bouwt `revenue_daily` automatisch opnieuw op met dezelfde totalen.
5. De `sync_calendar_entry` trigger maakt geen entries omdat `vehicle_id` NULL is.

### Resultaat
- Leaderboard en chauffeur-omzet voor april kloppen weer per chauffeur.
- Admin ziet de gereconstrueerde ritten in het rittenoverzicht herkenbaar aan locatie + notitie en kan ze indien nodig aan een ander voertuig/wagen koppelen of verwijderen.
- Februari-data blijft zoals het was.

### Bestanden / acties
| Actie | Doel |
|---|---|
| Migratie: `DELETE FROM revenue_daily WHERE date BETWEEN '2026-04-01' AND '2026-04-30'` | Voorkomt verdubbeling door trigger |
| Insert tool: `INSERT INTO rides (...)` per chauffeur/payment_method/dag | Reconstructie van ritten |


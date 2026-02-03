

# Plan: FRADES Admin Dashboard - Volledig Beheersysteem

## Samenvatting
Dit plan bouwt een uitgebreid admin dashboard met alle benodigde functionaliteiten voor het beheren van een professionele chauffeursdienst. Het dashboard verbindt met echte database data, bevat uitgebreide KPI's, omzetdagboek functionaliteit, weekplanning met beschikbaarheidsblokken, en PDF export mogelijkheden.

---

## Jouw Specifieke Vereisten

| Vereiste | Implementatie |
|----------|---------------|
| Chauffeurs toevoegen + inloggegevens | Supabase Auth invite flow + driver rol toewijzing |
| Voertuigen toevoegen | CRUD interface met alle voertuigdetails |
| Weekplanning met beschikbaarheidsuren | Availability slots per chauffeur, alleen beschikbare tijden boekbaar |
| Chauffeur per rit bepalen | Toewijzingsinterface in kalender en ritdetails |
| Omzetdata + filter + PDF | Revenue dashboard met filters en jsPDF export |
| Ritdata + filter + PDF | Ritten overzicht met filters en PDF export |
| Uitgebreide KPI's | Dashboard met alle relevante metrics |
| Omzetdagboek | Dagelijks overzicht per chauffeur en bedrijfstotaal |
| Customer management + preferences | Klantoverzicht met volledige preference viewer |

---

## Onderdeel 1: Dashboard KPI's

### Live Statistieken Grid

```text
+------------------+-------------------+-------------------+-------------------+
| OMZET VANDAAG    | OMZET DEZE WEEK   | OMZET DEZE MAAND  | OMZET VORIGE MAAND|
| €1.234,00        | €5.678,00         | €23.456,00        | €21.890,00        |
| +12% vs gisteren | +8% vs vorige wk  | 67% van target    | Target: €25.000   |
+------------------+-------------------+-------------------+-------------------+

+------------------+-------------------+-------------------+-------------------+
| ACTIEVE RITTEN   | RITTEN VANDAAG    | RITTEN DEZE MAAND | GEM. RITPRIJS     |
| 3                | 18                | 342               | €68,50            |
| [real-time]      | 15 voltooid       | +12% vs vorige mnd| +€2,30 vs vorige  |
+------------------+-------------------+-------------------+-------------------+

+------------------+-------------------+-------------------+-------------------+
| ONLINE CHAUFFEURS| BEZETTINGSGRAAD   | ACTIEVE KLANTEN   | NIEUWE KLANTEN    |
| 4/5              | 78%               | 156               | 12 deze maand     |
| Ahmed, Pieter... | Gemiddeld vandaag | Met >=1 rit       | +4 vs vorige mnd  |
+------------------+-------------------+-------------------+-------------------+

+------------------+-------------------+-------------------+-------------------+
| WALLET SALDI     | OPEN FACTUREN     | GEM. RATING       | ANNULERINGSRATIO  |
| €2.340 totaal    | €4.567,00         | 4.87 / 5          | 3.2%              |
| 45 klanten       | 8 facturen        | Uit 892 ritten    | -0.5% vs vorige   |
+------------------+-------------------+-------------------+-------------------+
```

### KPI Formules

| KPI | Berekening |
|-----|------------|
| Omzet Vandaag | `SUM(price) FROM rides WHERE status='completed' AND DATE(completed_at)=TODAY` |
| Omzet Week | `SUM(price) WHERE completed_at >= start_of_week` |
| Bezettingsgraad | `(Uren met actieve rit / Beschikbare uren) * 100` |
| Gem. Ritprijs | `SUM(price) / COUNT(rides) voor periode` |
| Annuleringsratio | `COUNT(cancelled) / COUNT(total) * 100` |

---

## Onderdeel 2: Omzetdagboek

### Dagelijks Omzetoverzicht

```text
+-----------------------------------------------+
| OMZETDAGBOEK                   [PDF Export]   |
+-----------------------------------------------+
| Periode: [Februari 2026 v]  [1-28 Feb 2026]  |
+-----------------------------------------------+

MAANDOVERZICHT
+-----------------------------------------------+
| Totale omzet februari: €23.456,00             |
| Aantal ritten: 342                            |
| Gemiddelde per dag: €837,71                   |
| Beste dag: Zaterdag 8 Feb (€1.456,00)        |
+-----------------------------------------------+

DAGELIJKSE BREAKDOWN
+-----------------------------------------------+
| DATUM       | BEDRIJF TOTAAL | RITTEN | GEM   |
|-------------|----------------|--------|-------|
| Ma 3 Feb    | €1.234,00      | 18     | €68,56|
| Di 4 Feb    | €987,50        | 14     | €70,54|
| Wo 5 Feb    | €1.123,00      | 16     | €70,19|
| ...         | ...            | ...    | ...   |
+-----------------------------------------------+

PER CHAUFFEUR (klik om uit te vouwen)
+-----------------------------------------------+
| ▼ Maandag 3 Februari 2026                     |
|   +----------------------------------------+  |
|   | CHAUFFEUR      | RITTEN | OMZET | GEM  |  |
|   |----------------|--------|-------|------|  |
|   | Ahmed Hassan   | 8      | €567  | €70,88| |
|   | Pieter Smit    | 6      | €423  | €70,50| |
|   | Jan de Boer    | 4      | €244  | €61,00| |
|   +----------------------------------------+  |
|   | TOTAAL         | 18     | €1.234|       |  |
|   +----------------------------------------+  |
+-----------------------------------------------+
```

### Omzetdagboek Features
- Filter per maand, week, of custom periode
- Breakdown per chauffeur per dag
- Vergelijking met vorige periode
- Trend grafiek (optioneel)
- PDF export met alle details

---

## Onderdeel 3: Weekplanning & Beschikbaarheid

### Nieuwe Database Tabel: `driver_availability`

```text
id: uuid (PK)
driver_id: uuid (ref drivers)
day_of_week: integer (0=zondag, 1=maandag, etc.)
start_time: time (bijv. "08:00")
end_time: time (bijv. "18:00")
is_recurring: boolean (wekelijks terugkerend)
specific_date: date (voor uitzonderingen)
is_available: boolean (true=beschikbaar, false=geblokkeerd)
created_at: timestamp
```

### Weekplanning Interface

```text
+-----------------------------------------------+
| WEEKPLANNING                      [Opslaan]   |
+-----------------------------------------------+
| Chauffeur: [Ahmed Hassan      v]              |
+-----------------------------------------------+

STANDAARD WERKROOSTER (wekelijks)
+-----------------------------------------------+
|      | MA    | DI    | WO    | DO    | VR    | ZA    | ZO    |
|------|-------|-------|-------|-------|-------|-------|-------|
|08:00 | [===] | [===] | [===] | [===] | [===] | [===] |       |
|09:00 | [===] | [===] | [===] | [===] | [===] | [===] |       |
|...   | ...   | ...   | ...   | ...   | ...   | ...   |       |
|18:00 | [===] | [===] | [===] | [===] | [===] |       |       |
+-----------------------------------------------+

[===] = Beschikbaar (klik om te togglen)
[ X ] = Niet beschikbaar / Geblokkeerd

UITZONDERINGEN
+-----------------------------------------------+
| + Uitzondering toevoegen                      |
|------------------------------------------------|
| 14 Feb 2026 | 08:00-12:00 | Niet beschikbaar  |
| 21 Feb 2026 | Hele dag    | Vrij              |
+-----------------------------------------------+
```

### Booking Validatie

Bij het boeken van een rit:
1. Check `driver_availability` voor gekozen datum/tijd
2. Toon alleen beschikbare chauffeurs in dropdown
3. Blokkeer booking buiten beschikbare uren
4. Waarschuw bij overlap met bestaande ritten

---

## Onderdeel 4: Chauffeursbeheer

### Chauffeur Toevoegen Workflow

```text
+-----------------------------------------------+
| NIEUWE CHAUFFEUR TOEVOEGEN              [X]   |
+-----------------------------------------------+

STAP 1: ACCOUNT AANMAKEN
+-----------------------------------------------+
| Een uitnodiging wordt gestuurd naar het       |
| opgegeven e-mailadres.                        |
|                                               |
| Volledige naam: [_________________________]   |
| E-mailadres:    [_________________________]   |
| Telefoon:       [+32 _____________________]   |
|                                               |
| ☑ Stuur welkomstmail met login instructies   |
+-----------------------------------------------+

STAP 2: CHAUFFEUR DETAILS
+-----------------------------------------------+
| Rijbewijsnummer:  [BE-____________________]   |
| Rijbewijs geldig tot: [__/__/____]           |
| Wagen toewijzen:  [Geen / Selecteer... v]    |
+-----------------------------------------------+

STAP 3: WERKROOSTER (optioneel nu)
+-----------------------------------------------+
| ○ Standaard rooster (Ma-Vr 08:00-18:00)      |
| ○ Aangepast rooster instellen                |
| ○ Later configureren                          |
+-----------------------------------------------+

[Annuleren]                [Uitnodiging Versturen]
+-----------------------------------------------+
```

### Technische Flow voor Account Aanmaken

1. Admin vult gegevens in
2. Edge function `invite-driver`:
   - Maak account via `supabase.auth.admin.inviteUserByEmail()`
   - Maak `profiles` record met basis info
   - Maak `drivers` record met license_number
   - Ken `driver` rol toe in `user_roles`
3. Chauffeur ontvangt e-mail met magic link
4. Bij eerste login: wachtwoord instellen

---

## Onderdeel 5: Voertuigenbeheer

### Voertuig Toevoegen/Bewerken

```text
+-----------------------------------------------+
| VOERTUIG TOEVOEGEN                      [X]   |
+-----------------------------------------------+

BASISGEGEVENS
+-----------------------------------------------+
| Merk:         [Mercedes_______________] *     |
| Model:        [E-Klasse_______________] *     |
| Kenteken:     [1-ABC-123______________] *     |
| Kleur:        [Zwart__________________]       |
| Bouwjaar:     [2023___]                       |
+-----------------------------------------------+

CAPACITEIT
+-----------------------------------------------+
| Aantal stoelen: [4 v]                         |
| Geschikt voor rolstoel: ☐                     |
| Kinderzitje beschikbaar: ☑                    |
+-----------------------------------------------+

THUISBASIS & AFBEELDING
+-----------------------------------------------+
| Thuisbasis: [Brussel__________________]       |
| Afbeelding: [Upload] of [URL invoeren]       |
|             [Preview van afbeelding]          |
+-----------------------------------------------+

TARIEVEN (optioneel - anders standaard)
+-----------------------------------------------+
| ☐ Afwijkend tarief voor dit voertuig         |
|   Toeslag: [__] % bovenop standaardtarief    |
+-----------------------------------------------+

STATUS
+-----------------------------------------------+
| ○ Beschikbaar  ● In gebruik  ○ Onderhoud     |
+-----------------------------------------------+

[Annuleren]                          [Opslaan]
+-----------------------------------------------+
```

---

## Onderdeel 6: Rittendata & Export

### Ritten Overzicht met Filters

```text
+-----------------------------------------------+
| RITTEN                      [Export PDF] [CSV]|
+-----------------------------------------------+

FILTERS
+-----------------------------------------------+
| Periode: [Deze maand v] [01/02/2026]-[28/02] |
| Chauffeur: [Alle v]                           |
| Voertuig: [Alle v]                            |
| Status: [Alle v] ☐Pending ☐InProgress ☐Done ☐Cancelled
| Klant: [Zoeken...________________]            |
| Betaalmethode: [Alle v]                       |
| Min. bedrag: [€___] Max: [€___]              |
+-----------------------------------------------+

RESULTATEN (342 ritten gevonden)
+-----------------------------------------------+
| # | DATUM/TIJD    | KLANT      | ROUTE        | CHAUFFEUR | PRIJS  | STATUS |
|---|---------------|------------|--------------|-----------|--------|--------|
| 1 | 03/02 09:15   | J. de Vries| AMS → SCH    | Ahmed     | €45,00 | ✓ Done |
| 2 | 03/02 10:30   | Bedrijf XY | RTM → DH     | Pieter    | €67,50 | ✓ Done |
| 3 | 03/02 14:00   | M. Jansen  | UTR → AMS    | Ahmed     | €52,00 | ⏳ Pend |
|...|...            |...         |...           |...        |...     |...     |
+-----------------------------------------------+

SAMENVATTING SELECTIE
+-----------------------------------------------+
| Totaal ritten: 342 | Totale omzet: €23.456   |
| Gem. prijs: €68,50 | Gem. afstand: 34,2 km   |
+-----------------------------------------------+
```

### PDF Export Formaat

```text
+-----------------------------------------------+
|                  FRADES                       |
|            Rittenrapport                      |
|        Periode: 1-28 Februari 2026           |
+-----------------------------------------------+

Gegenereerd op: 03/02/2026 14:30

SAMENVATTING
--------------------------------------------
Totaal aantal ritten:     342
Voltooide ritten:         328
Geannuleerde ritten:      14 (4.1%)
Totale omzet:             €23.456,00
Gemiddelde ritprijs:      €68,50
Gemiddelde afstand:       34,2 km

PER CHAUFFEUR
--------------------------------------------
Ahmed Hassan:    156 ritten  €10.234,00
Pieter Smit:     112 ritten  €7.654,00
Jan de Boer:      74 ritten  €5.568,00

DETAIL OVERZICHT
--------------------------------------------
[Tabel met alle gefilterde ritten]
```

---

## Onderdeel 7: Omzetdata & Export

### Omzet Dashboard

```text
+-----------------------------------------------+
| OMZET                       [Export PDF] [CSV]|
+-----------------------------------------------+

PERIODE SELECTIE
+-----------------------------------------------+
| [Vandaag] [Deze week] [Deze maand] [Custom]   |
| Van: [01/02/2026]  Tot: [28/02/2026]         |
| Vergelijk met: [Vorige maand v]               |
+-----------------------------------------------+

OMZET OVERZICHT
+-----------------------------------------------+
|                    | HUIDIG    | VORIG   | Δ%  |
|--------------------|-----------|---------|-----|
| Totale omzet       | €23.456   | €21.890 | +7% |
| Aantal ritten      | 342       | 318     | +8% |
| Gem. ritprijs      | €68,50    | €68,83  | -0.5%|
| Gem. per dag       | €837,71   | €781,07 | +7% |
| Beste dag          | €1.456    | €1.234  | +18%|
+-----------------------------------------------+

PER CHAUFFEUR
+-----------------------------------------------+
| CHAUFFEUR      | RITTEN | OMZET     | GEM   | % |
|----------------|--------|-----------|-------|---|
| Ahmed Hassan   | 156    | €10.234   | €65,60|44%|
| Pieter Smit    | 112    | €7.654    | €68,34|33%|
| Jan de Boer    | 74     | €5.568    | €75,24|24%|
+-----------------------------------------------+

PER BETAALMETHODE
+-----------------------------------------------+
| METHODE  | RITTEN | OMZET     | %    |
|----------|--------|-----------|------|
| Stripe   | 198    | €13.567   | 58%  |
| Wallet   | 87     | €5.890    | 25%  |
| Cash     | 34     | €2.345    | 10%  |
| Factuur  | 23     | €1.654    | 7%   |
+-----------------------------------------------+
```

---

## Onderdeel 8: Klantenbeheer

### Klanten Overzicht

```text
+-----------------------------------------------+
| KLANTEN                    [Export] [Filter v]|
+-----------------------------------------------+

QUICK FILTERS
+-----------------------------------------------+
| [Alle] [Particulier] [Zakelijk] [Nieuw]      |
| Zoeken: [naam, email, telefoon...________]   |
+-----------------------------------------------+

KLANTEN STATISTIEKEN
+-----------------------------------------------+
| Totaal: 245 | Particulier: 198 | Zakelijk: 47|
| Actief (30d): 156 | Nieuwe (30d): 12         |
| Wallet saldo totaal: €2.340                   |
+-----------------------------------------------+

KLANTEN LIJST
+-----------------------------------------------+
| KLANT           | TYPE   | RITTEN | LTV     | STATUS      |
|-----------------|--------|--------|---------|-------------|
| Jan de Vries    | Part.  | 23     | €1.567  | Actief      |
| Bedrijf XYZ     | Zak.   | 156    | €12.345 | Maand.fact. |
| Maria Jansen    | Part.  | 5      | €234    | Nieuw       |
|...              |...     |...     |...      |...          |
+-----------------------------------------------+
```

### Klant Detail Modal met Preferences

```text
+-----------------------------------------------+
| KLANT: Jan de Vries                     [X]   |
+-----------------------------------------------+

TABS: [Profiel] [Preferences] [Ritten] [Betalingen]

═══════════════════════════════════════════════
TAB: PROFIEL
═══════════════════════════════════════════════
+-----------------------------------------------+
| CONTACTGEGEVENS                               |
| Email: jan.devries@email.nl                   |
| Telefoon: +32 496 12 34 56                   |
| Account sinds: 15 januari 2026               |
|                                               |
| ACCOUNT TYPE                                  |
| ○ Particulier  ● Zakelijk                    |
|                                               |
| ZAKELIJKE GEGEVENS (indien zakelijk)         |
| Bedrijfsnaam: [________________________]     |
| BTW-nummer: [BE____________________]         |
| Factuurvoorkeur: ○ Per rit ● Maandelijks     |
|                                               |
| BETALINGSOPTIES                               |
| ☑ Cash betaling beschikbaar (23 ritten)      |
| ☐ Op factuur (alleen zakelijk)               |
| Wallet saldo: €45,00                          |
+-----------------------------------------------+

═══════════════════════════════════════════════
TAB: PREFERENCES (read-only voor admin)
═══════════════════════════════════════════════
+-----------------------------------------------+
| COMMUNICATIE                                  |
| Voorkeur: 🔇 Stille rit / 💬 Praatgraag       |
| Huidige keuze: [Praatgraag]                  |
|                                               |
| MUZIEKVOORKEUREN                              |
| Genres: Pop, Jazz, Classical, Lounge          |
|                                               |
| PLAYLISTS                                     |
| • Spotify: "Chill Vibes" - spotify.com/...   |
| • Apple Music: "Road Trip" - music.apple...   |
|                                               |
| FAVORIETE LOCATIES                            |
| 🏠 Thuis: Brusselsesteenweg 123, Brussel     |
| 🏢 Werk: Kunstlaan 56, Brussel               |
| ✈️ Luchthaven: Brussels Airport              |
+-----------------------------------------------+

═══════════════════════════════════════════════
TAB: RITTEN
═══════════════════════════════════════════════
+-----------------------------------------------+
| STATISTIEKEN                                  |
| Totaal ritten: 23                             |
| Gemiddelde prijs: €68,13                     |
| Lifetime value: €1.567,00                    |
| Laatste rit: 2 februari 2026                 |
|                                               |
| RECENTE RITTEN                                |
| 02/02 14:30 | Thuis → Werk | €34,50 | ✓      |
| 01/02 09:00 | Werk → Airport | €45,00 | ✓    |
| ...                                           |
+-----------------------------------------------+

═══════════════════════════════════════════════
TAB: BETALINGEN
═══════════════════════════════════════════════
+-----------------------------------------------+
| WALLET                                        |
| Huidig saldo: €45,00                         |
| Laatste opwaardering: €50,00 (30/01)         |
|                                               |
| OPGESLAGEN KAARTEN                            |
| 💳 Visa •••• 4242 (standaard)                |
|                                               |
| RECENTE TRANSACTIES                           |
| +€50,00 | Opwaardering | 30/01/2026          |
| -€34,50 | Rit betaling | 02/02/2026          |
| ...                                           |
+-----------------------------------------------+
```

---

## Onderdeel 9: Tab Structuur

### Nieuwe Admin Tabs

```text
TABS:
[Dashboard] [Kalender] [Ritten] [Chauffeurs] [Wagens] [Klanten] [Omzet] [Facturatie] [Prijzen] [Instellingen]
```

| Tab | Inhoud |
|-----|--------|
| Dashboard | KPI overzicht, quick stats, omzetdagboek widget |
| Kalender | Weekplanning, ritten per dag, beschikbaarheid |
| Ritten | Alle ritten met filters en PDF export |
| Chauffeurs | CRUD, planning, statistieken |
| Wagens | CRUD, status, toewijzing |
| Klanten | Overzicht, details, preferences viewer |
| Omzet | Omzetdata, filters, dagboek, PDF export |
| Facturatie | Facturen overzicht, genereren, versturen |
| Prijzen | Tarieven configuratie |
| Instellingen | Bedrijfsgegevens, systeem configuratie |

---

## Onderdeel 10: Database Uitbreidingen

### Nieuwe Tabel: `driver_availability`

```sql
CREATE TABLE driver_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE NOT NULL,
  day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_recurring BOOLEAN DEFAULT true,
  specific_date DATE,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### Nieuwe Tabel: `revenue_daily` (gedenormaliseerd voor performance)

```sql
CREATE TABLE revenue_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  ride_count INTEGER DEFAULT 0,
  driver_breakdown JSONB DEFAULT '{}',
  payment_method_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

### Trigger voor revenue_daily update

Bij elke voltooide rit: automatisch `revenue_daily` bijwerken met omzetdata per chauffeur.

---

## Onderdeel 11: Edge Functions

### Nieuwe Edge Functions

| Function | Doel |
|----------|------|
| `invite-driver` | Chauffeur account aanmaken en uitnodigen |
| `generate-pdf-report` | PDF genereren voor ritten/omzet rapporten |
| `calculate-daily-revenue` | Dagelijkse omzetberekening (cron job) |

---

## Onderdeel 12: Component Architectuur

### Admin Components

```text
src/components/admin/
├── StatsCard.tsx (bestaand)
├── KPIGrid.tsx
├── RevenueDiary.tsx
├── RevenueChart.tsx
├── DriverAvailabilityGrid.tsx
├── DriverDialog.tsx
├── VehicleDialog.tsx
├── RideTable.tsx
├── RideFilters.tsx
├── CustomerTable.tsx
├── CustomerDetailModal.tsx
├── CustomerPreferencesViewer.tsx
├── InvoiceTable.tsx
├── InvoiceGenerator.tsx
├── PricingForm.tsx
├── PDFExportButton.tsx
└── DataExportMenu.tsx
```

### Hooks

```text
src/hooks/
├── useAdminStats.ts
├── useRevenueDiary.ts
├── useDriverAvailability.ts
├── useVehicles.ts
├── useDrivers.ts
├── useRidesAdmin.ts
├── useCustomersAdmin.ts
├── useInvoicesAdmin.ts
├── usePDFExport.ts
└── usePricing.ts
```

---

## Implementatie Volgorde

| Fase | Onderdeel | Complexiteit |
|------|-----------|--------------|
| 1 | Database migraties (availability, revenue_daily) | Medium |
| 2 | Data hooks voor alle admin queries | Medium |
| 3 | Dashboard KPI's met live data | Medium |
| 4 | Omzetdagboek component | Medium |
| 5 | Voertuigenbeheer (CRUD) | Low |
| 6 | Chauffeursbeheer + invite flow | High |
| 7 | Weekplanning / beschikbaarheid | High |
| 8 | Ritten overzicht + filters | Medium |
| 9 | Klantenbeheer + preferences viewer | Medium |
| 10 | PDF export functionaliteit | Medium |
| 11 | Facturatie tab | Medium |
| 12 | Prijzen configuratie | Low |

---

## Technische Details

### PDF Export Library
Gebruik `jsPDF` + `jspdf-autotable` voor PDF generatie:
- Ritten rapporten
- Omzet rapporten
- Facturen

### Beschikbaarheids Check bij Booking

```typescript
// Bij het selecteren van datum/tijd:
const availableDrivers = await supabase
  .from('driver_availability')
  .select('driver_id')
  .eq('day_of_week', selectedDayOfWeek)
  .lte('start_time', selectedTime)
  .gte('end_time', selectedTime)
  .eq('is_available', true);
```

### Omzetdagboek Query

```sql
SELECT 
  DATE(completed_at) as date,
  driver_id,
  COUNT(*) as ride_count,
  SUM(price) as total_revenue
FROM rides
WHERE status = 'completed'
  AND completed_at >= :start_date
  AND completed_at <= :end_date
GROUP BY DATE(completed_at), driver_id
ORDER BY date DESC, total_revenue DESC;
```


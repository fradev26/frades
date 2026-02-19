

# Facturatiepagina Business Dashboard: Vernieuwde UI + Peppol Info

## Wat verandert

### 1. Facturatiefrequentie toggle (wekelijks / maandelijks)
- Bovenaan de pagina komt een Switch-toggle waarmee de klant kan kiezen tussen **wekelijkse** of **maandelijkse** facturatie.
- De voorkeur wordt opgeslagen in de `profiles` tabel via een nieuw veld `invoice_preference` (dat al bestaat als kolom met type `USER-DEFINED`). We controleren of de huidige waarden `weekly` en `monthly` ondersteund worden, en voegen indien nodig een migratie toe.
- Bij het wisselen wordt de keuze direct opgeslagen en getoond met een bevestiging via toast.
- De samenvatting ("Lopende periode") past zich automatisch aan: bij wekelijks toont het de huidige week, bij maandelijks de huidige maand.

### 2. Vereenvoudigde UI
- Overzichtskaart bovenaan met totaalbedrag en aantal ritten voor de lopende periode (week of maand).
- Rittype-verdeling wordt compacter weergegeven (enkele regel per type in plaats van 4 aparte kaarten).
- Facturentabel blijft, met duidelijke kolommen: nummer, periode, bedrag, status, download-knop.
- Lege state wanneer er nog geen facturen zijn.

### 3. Peppol integratie - mogelijkheden
Peppol e-facturatie wordt in Belgie verplicht per 1 januari 2026 voor B2B-transacties. Er zijn drie realistische opties:

| Optie | Beschrijving | Complexiteit |
|---|---|---|
| **Peppol Box API** | Belgische SaaS (peppol-box.be). JSON + PDF versturen via REST API, zij verzorgen de Peppol-levering. Vanaf 5 EUR/maand. | Laag |
| **Peppox API** | Unified REST API voor Peppol. UBL XML genereren en versturen. Developer-friendly, multi-tenant. | Gemiddeld |
| **Directe Access Point** | Eigen Peppol Access Point registratie + UBL XML generatie conform EN 16931. | Hoog |

**Aanbeveling**: Start met Peppol Box of Peppox als tussenlaag. Beide bieden een simpele REST API die vanuit een edge function aangeroepen kan worden. De huidige PDF-factuurgeneratie kan dan aangevuld worden met een Peppol-verzending. Dit wordt niet in deze iteratie gebouwd, maar de architectuur houdt er rekening mee.

## Technische Details

### Database migratie
- Controleren of het bestaande `invoice_preference` veld op `profiles` de waarden `weekly` en `monthly` accepteert. Zo niet, wordt het enum-type uitgebreid.

### Bestanden die wijzigen

| Bestand | Wijziging |
|---|---|
| `src/pages/business/BusinessInvoices.tsx` | Volledige UI-vernieuwing: toggle voor frequentie, compactere rittype-weergave, verbeterde facturentabel met lege state |
| `src/hooks/useBusinessInvoices.ts` | Dynamische periodeberekening (week vs. maand) op basis van `invoice_preference` uit het profiel |
| `src/i18n/locales/nl/business.json` | Nieuwe keys voor toggle-labels en periodeteksten |
| `src/i18n/locales/en/business.json` | Engelse vertalingen |
| `src/i18n/locales/fr/business.json` | Franse vertalingen |
| `src/i18n/locales/de/business.json` | Duitse vertalingen |

### Nieuwe logica in `useBusinessInvoices`
- Profiel ophalen om `invoice_preference` te lezen
- Periodeberekening: als `weekly`, bereken start/einde van de huidige week (maandag-zondag); als `monthly`, huidige maand
- Mutation toevoegen om `invoice_preference` te updaten via `supabase.from('profiles').update()`

### UI-componenten
- `Switch` + `Label` voor de toggle (bestaande shadcn componenten)
- Compactere rittype-weergave als horizontale badges of inline lijst
- Facturentabel met `EmptyState` wanneer geen facturen beschikbaar


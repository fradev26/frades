

# Plan: UBER Dagontvangsten Dagboek

## Overzicht

Een nieuw "Dagontvangsten" dagboek toevoegen aan het admin-panel waar chauffeurs dagelijks screenshots van hun UBER (of andere platform) omzetoverzichten kunnen uploaden. De admin kan deze screenshots bekijken en de omzetgegevens worden geaggregeerd en weergegeven in het dashboard.

---

## Functionaliteit

### Voor Chauffeurs
- Chauffeurs krijgen een nieuwe sectie op hun dashboard (`/chauffeur`) om een screenshot van hun dagomzet te uploaden
- Ze kunnen een bedrag invoeren en een screenshot bijvoegen
- De upload is per dag - ze kunnen hun inzending later nog bewerken

### Voor Admins
- Nieuwe pagina `/admin/daily-receipts` (Dagontvangsten)
- Kalender-weergave per maand met overzicht van alle chauffeurs
- Per dag zien hoeveel chauffeurs hebben ingediend en het totale bedrag
- Klikken op een dag opent de details met screenshots en bedragen per chauffeur
- Maandelijkse totalen en overzichten

### Dashboard Integratie
- De ingediende omzetcijfers worden verwerkt in de bestaande KPI charts

---

## Database Wijzigingen

### Nieuwe tabel: `driver_daily_receipts`

| Kolom | Type | Beschrijving |
|-------|------|-------------|
| `id` | uuid | Primary key |
| `driver_id` | uuid | FK naar drivers |
| `date` | date | De datum van de ontvangsten |
| `amount` | numeric | Ingevoerd omzetbedrag |
| `screenshot_url` | text | URL naar de geüploade screenshot |
| `notes` | text | Optionele opmerkingen |
| `created_at` | timestamp | Aanmaakdatum |
| `updated_at` | timestamp | Laatst bijgewerkt |

### Nieuwe storage bucket: `daily-receipts`
- Publieke bucket voor het opslaan van screenshots
- RLS policies voor chauffeurs (eigen uploads) en admins (alle bekijken)

---

## Nieuwe Bestanden

### Frontend

```text
src/pages/admin/AdminDailyReceipts.tsx       - Admin pagina met maandoverzicht
src/components/admin/DailyReceiptsDiary.tsx  - Hoofdcomponent met kalender
src/components/admin/DailyReceiptRow.tsx     - Rij per dag met chauffeur details
src/components/driver/DailyReceiptUpload.tsx - Upload component voor chauffeurs
src/hooks/useDailyReceipts.ts                - Data fetching hook
src/hooks/useDriverDailyReceipt.ts           - Hook voor chauffeur uploads
```

### Database

```text
Migration: create_driver_daily_receipts_table
Migration: create_daily_receipts_storage_bucket
```

---

## UI Ontwerp

### Admin Dagontvangsten Pagina

```text
┌─────────────────────────────────────────────────────────┐
│ Dagontvangsten                    [◀ Maart 2024 ▶] [PDF]│
├─────────────────────────────────────────────────────────┤
│ ┌──────────────┬──────────────┬──────────────┐          │
│ │ Totaal      │ Ingediend    │ Niet ingediend│          │
│ │ €12.450     │ 5 chauffeurs │ 1 chauffeur   │          │
│ └──────────────┴──────────────┴──────────────┘          │
├─────────────────────────────────────────────────────────┤
│ Vr 15 Mrt    │ €850,00  │ 4/5 chauffeurs  │    [▼]     │
│ ├─ Jan       │ €250,00  │ [🖼️ Screenshot]              │
│ ├─ Piet      │ €300,00  │ [🖼️ Screenshot]              │
│ ├─ Klaas     │ €150,00  │ [🖼️ Screenshot]              │
│ └─ Lisa      │ €150,00  │ [🖼️ Screenshot]              │
├─────────────────────────────────────────────────────────┤
│ Do 14 Mrt    │ €720,00  │ 3/5 chauffeurs  │    [▼]     │
└─────────────────────────────────────────────────────────┘
```

### Chauffeur Upload Sectie

```text
┌─────────────────────────────────────────────┐
│ 📊 Dagontvangsten                           │
│ Upload je omzetoverzicht van vandaag        │
├─────────────────────────────────────────────┤
│ Bedrag: [€_______]                          │
│                                             │
│ ┌─────────────────────────────────┐         │
│ │  📷 Sleep screenshot hier       │         │
│ │     of klik om te uploaden      │         │
│ └─────────────────────────────────┘         │
│                                             │
│ [Opslaan]                                   │
└─────────────────────────────────────────────┘
```

---

## Wijzigingen aan Bestaande Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/App.tsx` | Route toevoegen voor `/admin/daily-receipts` |
| `src/components/admin/AdminSidebar.tsx` | Menu-item "Dagontvangsten" toevoegen |
| `src/pages/Chauffeur.tsx` | Upload sectie toevoegen aan het dashboard |
| `src/components/admin/KPIDashboard.tsx` | Optioneel: externe omzet integreren in charts |

---

## Technische Details

### Storage Bucket SQL

```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('daily-receipts', 'daily-receipts', true);

-- RLS: Chauffeurs kunnen eigen uploads doen
CREATE POLICY "Drivers can upload own receipts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'daily-receipts' AND
  EXISTS (SELECT 1 FROM drivers WHERE profile_id = auth.uid())
);

-- RLS: Admins kunnen alles zien
CREATE POLICY "Admins can view all receipts"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'daily-receipts' AND is_admin()
);
```

### Tabel RLS Policies

```sql
-- Chauffeurs kunnen alleen eigen receipts CRUD
CREATE POLICY "Drivers can manage own receipts"
ON driver_daily_receipts FOR ALL TO authenticated
USING (driver_id = get_driver_id())
WITH CHECK (driver_id = get_driver_id());

-- Admins kunnen alles
CREATE POLICY "Admins can manage all receipts"
ON driver_daily_receipts FOR ALL TO authenticated
USING (is_admin())
WITH CHECK (is_admin());
```

---

## Implementatie Volgorde

1. **Database**: Tabel en storage bucket aanmaken met RLS
2. **Hooks**: `useDailyReceipts` en `useDriverDailyReceipt` maken
3. **Chauffeur**: Upload component toevoegen aan `/chauffeur`
4. **Admin**: Nieuwe pagina en component maken
5. **Navigation**: Route en sidebar menu-item toevoegen
6. **Dashboard**: Optioneel integreren in KPI dashboard


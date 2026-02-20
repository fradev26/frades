
# Bedrijfsprofiel UI/UX verbeteren

## Wat er verandert

### 1. Icoontjes verwijderen bij labels
Alle icoontjes (Building2, Hash, User, Phone, Mail, MapPin) worden verwijderd uit de labels. De labels worden plain text zonder iconen voor een schonere look.

### 2. Factuuradres opsplitsen in aparte velden
Het grote Textarea-vak voor factuuradres wordt vervangen door 3 aparte invoervelden in een grid:
- **Straat + nummer** (breed veld, volledige rij)
- **Postcode** (smal veld)
- **Stad** (breed veld)

De waarden worden gecombineerd opgeslagen in het bestaande `billing_address` veld (gescheiden door komma's) en bij het laden weer gesplitst. Geen database-wijziging nodig.

### 3. Opslaan-knop compacter
De knop wordt niet meer full-width maar rechts uitgelijnd, consistent met de AdminSettings-pagina.

## Technisch

### Bestand: `src/pages/business/BusinessProfile.tsx`

- **Imports**: Verwijder `Textarea` en alle lucide-iconen behalve `Save` en `Loader2`
- **State**: Vervang `billing_address: ""` door drie velden: `billing_street: ""`, `billing_zip: ""`, `billing_city: ""`
- **Data laden**: Bij het ophalen van `billing_address` wordt de string gesplitst op komma's naar de drie velden
- **Opslaan**: De drie velden worden samengevoegd tot een string `"straat, postcode stad"` voor opslag in `billing_address`
- **Labels**: Alle `<Label>` elementen krijgen plain text zonder `flex items-center gap-1.5` en zonder icoon-componenten
- **Factuuradres layout**: Straat op volledige rij, postcode + stad naast elkaar in een 2-koloms grid (1fr / 2fr verhouding)
- **Opslaan-knop**: `w-full` wordt vervangen door een `flex justify-end` wrapper

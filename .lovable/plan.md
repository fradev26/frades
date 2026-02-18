

## Chauffeurs dynamisch beheerbaar via Admin

De huidige hardcoded 2-chauffeurs array in `About.tsx` wordt vervangen door een dynamische lijst uit de database, volledig bewerkbaar via het admin-paneel -- inclusief toevoegen en verwijderen van chauffeurs.

---

### Datamodel

Een enkele `system_settings` key: `team_drivers` met als waarde een JSON-array:

```text
[
  { "name": "Chauffeur 1", "image": "https://...", "linkedin": "https://..." },
  { "name": "Chauffeur 2", "image": "https://...", "linkedin": "https://..." }
]
```

Dit is flexibeler dan losse keys per chauffeur -- je kunt er onbeperkt toevoegen of verwijderen.

### RLS-aanpassing

De huidige `system_settings` RLS laat alleen `demo_mode_payments` publiek lezen. Er wordt een extra SELECT-policy toegevoegd zodat `team_drivers` ook zonder login leesbaar is op de About-pagina.

### Wat wordt er gebouwd?

**1. Admin Instellingen -- "Team / Over ons" kaart**

Nieuwe Card in `AdminSettings.tsx` met:
- Lijst van huidige chauffeurs met preview foto, naam en LinkedIn-URL
- Per chauffeur: foto-upload (naar `vehicle-images` bucket), naam-input, LinkedIn-input, verwijderknop
- "Chauffeur toevoegen" knop onderaan
- Opslaan via `useUpdateSystemSetting` (key: `team_drivers`)

```text
+-----------------------------------------------+
|  Team / Over ons                               |
|                                                 |
|  [foto]  Naam: [___________]                   |
|          LinkedIn: [___________]  [Verwijder]  |
|                                                 |
|  [foto]  Naam: [___________]                   |
|          LinkedIn: [___________]  [Verwijder]  |
|                                                 |
|  [+ Chauffeur toevoegen]                       |
|                                     [Opslaan]  |
+-----------------------------------------------+
```

**2. About.tsx -- dynamische rendering**

- Fetch `team_drivers` via `useSystemSetting('team_drivers')`
- Map over de array, render per chauffeur de bestaande kaart
- Grid past zich automatisch aan: `md:grid-cols-2` bij 2 chauffeurs, `md:grid-cols-3` bij 3, etc.
- Fallback naar initialen als geen foto

**3. Foto-upload**

- Upload naar bestaande `vehicle-images` bucket
- Pad: `team/{timestamp}-{filename}`
- Preview in admin na upload

---

### Bestanden

| Bestand | Actie |
|---|---|
| `src/pages/admin/AdminSettings.tsx` | Nieuwe "Team" card met dynamische chauffeurlijst, foto-upload, toevoegen/verwijderen |
| `src/pages/About.tsx` | Vervang hardcoded array door data uit `system_settings` |
| Database migration | Extra RLS SELECT policy op `system_settings` voor key `team_drivers` |


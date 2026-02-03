

# Plan: Vereenvoudig Chauffeur Onboarding voor Admin

## Overzicht

Dit plan lost twee problemen op:
1. Verberg de "Chauffeur" navigatieknop voor admins (zij hebben toegang via het admin dashboard)
2. Maak het voor admins makkelijker om chauffeurs toe te voegen met directe inloggegevens

---

## Wijziging 1: Verberg "Chauffeur" Knop voor Admins

### Bestand: `src/components/layout/Header.tsx`

**Huidige situatie (regel 43-48):**
```typescript
if (isDriver) {
  items.push({ label: "Chauffeur", path: "/chauffeur" });
}
if (isAdmin) {
  items.push({ label: "Admin", path: "/admin" });
}
```

**Nieuwe situatie:**
- Toon de "Chauffeur" link alleen als de gebruiker driver is EN NIET admin
- Admins beheren alles via het admin dashboard

---

## Wijziging 2: Directe Wachtwoord Instelling bij Chauffeur Toevoegen

### Huidige Flow
1. Admin voert e-mail en naam in
2. Systeem stuurt uitnodigingsmail naar chauffeur
3. Chauffeur klikt op link in mail
4. Chauffeur stelt zelf wachtwoord in
5. Chauffeur kan inloggen

### Nieuwe Flow
1. Admin voert e-mail, naam EN wachtwoord in
2. Account wordt direct aangemaakt met wachtwoord
3. Admin deelt credentials mondeling/via eigen kanaal met chauffeur
4. Chauffeur kan direct inloggen

---

## Technische Wijzigingen

### Bestand: `src/components/admin/DriverDialog.tsx`

Toevoegen aan het formulier:
- Wachtwoord veld (verplicht bij nieuwe chauffeur)
- Bevestig wachtwoord veld
- Validatie voor minimaal 6 karakters
- Toggle om credentials te tonen na aanmaken (optioneel)

### Bestand: `supabase/functions/invite-driver/index.ts`

Aanpassen om directe account creatie te ondersteunen:
- Gebruik `createUser` in plaats van `inviteUserByEmail` wanneer wachtwoord is opgegeven
- Behoud optie voor email-uitnodiging als backup

---

## UI Wijzigingen DriverDialog

### Nieuw Formulier Layout

```text
┌─────────────────────────────────────────────┐
│  Nieuwe Chauffeur Toevoegen                 │
├─────────────────────────────────────────────┤
│                                             │
│  Volledige naam *                           │
│  ┌─────────────────────────────────────┐    │
│  │ Jan Jansen                          │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  E-mailadres *                              │
│  ┌─────────────────────────────────────┐    │
│  │ jan@example.com                     │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  Wachtwoord *                               │
│  ┌─────────────────────────────────────┐    │
│  │ ••••••••••                          │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  Bevestig wachtwoord *                      │
│  ┌─────────────────────────────────────┐    │
│  │ ••••••••••                          │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  Telefoon                                   │
│  ┌─────────────────────────────────────┐    │
│  │ +32 496 12 34 56                    │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  Wagen toewijzen                            │
│  ┌─────────────────────────────────────┐    │
│  │ Selecteer een wagen (optioneel)   ▼ │    │
│  └─────────────────────────────────────┘    │
│                                             │
├─────────────────────────────────────────────┤
│                    [Annuleren] [Toevoegen]  │
└─────────────────────────────────────────────┘
```

### Succes Feedback

Na succesvol aanmaken tonen we een dialoog met de credentials:

```text
┌─────────────────────────────────────────────┐
│  ✓ Chauffeur Toegevoegd                     │
├─────────────────────────────────────────────┤
│                                             │
│  De chauffeur kan nu inloggen met:          │
│                                             │
│  E-mail: jan@example.com                    │
│  Wachtwoord: ••••••••                 [👁️]  │
│                                             │
│           [Kopiëren]  [Sluiten]             │
└─────────────────────────────────────────────┘
```

---

## Bestandswijzigingen

| Bestand | Actie |
|---------|-------|
| `src/components/layout/Header.tsx` | Wijzig conditie voor Chauffeur link |
| `src/components/admin/DriverDialog.tsx` | Voeg wachtwoord velden toe + succes feedback |
| `supabase/functions/invite-driver/index.ts` | Ondersteuning voor directe user creatie |
| `src/hooks/useDrivers.ts` | Update interface voor password parameter |

---

## Veiligheidsoverwegingen

- Wachtwoord wordt via HTTPS verzonden naar de edge function
- Wachtwoord wordt nooit opgeslagen in logs of database (alleen gehashed door Supabase Auth)
- Admin krijgt eenmalig de credentials te zien om door te geven
- Minimale wachtwoordlengte: 6 karakters (Supabase standaard)


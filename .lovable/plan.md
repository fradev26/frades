
# Bedrijfsnaam + Gebruikersnaam tonen in het menu

## Wat verandert er?

Onder het FRADES-logo in zowel de desktop-sidebar als het mobiele hamburgermenu wordt de bedrijfsnaam links uitgelijnd getoond, met daarnaast de voornaam en achternaam van de ingelogde gebruiker.

Voorbeeld:
```text
[FRADES logo]
Bedrijfsnaam ABC — Jan Janssen
```

## Technische aanpak

### 1. BusinessLayout.tsx
- De bestaande profile-query uitbreiden: naast `company_name` ook `full_name` ophalen
- Een nieuwe state `fullName` toevoegen
- Dit doorgeven aan `BusinessSidebar` (desktop) via een nieuwe prop
- In het mobiele hamburgermenu (Sheet) de regel onder het logo aanpassen: bedrijfsnaam + volledige naam naast elkaar, links uitgelijnd

### 2. BusinessSidebar.tsx
- Nieuwe prop `fullName?: string` toevoegen
- In de SidebarHeader onder het logo de bestaande `companyName`-tekst aanpassen: bedrijfsnaam en gebruikersnaam naast elkaar tonen, gescheiden door een em-dash of punt

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/business/BusinessLayout.tsx` | `full_name` ophalen uit profiles, doorgeven als prop, tonen in mobiel menu |
| `src/components/business/BusinessSidebar.tsx` | `fullName` prop ontvangen, tonen naast bedrijfsnaam in sidebar header |

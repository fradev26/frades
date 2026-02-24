
# Business dashboard mobiel-responsief maken

## Problemen
1. De desktop sidebar (BusinessSidebar) is altijd zichtbaar, ook op mobiel -- neemt ruimte in
2. Er zijn twee overlappende bottom-elementen: BusinessLayout's floating AI-balk EN de globale MobileBottomNav
3. Dashboard-inhoud (KPI-kaarten, snelkoppelingen, recente ritten) is niet geoptimaliseerd voor smalle schermen

## Oplossing

### 1. BusinessLayout.tsx -- Sidebar verbergen op mobiel, AI-balk bovenaan

- De `BusinessSidebar` wordt verborgen op mobiel (`hidden md:block` wrapper), want de navigatie komt al via de globale `MobileBottomNav`
- De floating AI-balk onderaan wordt verwijderd op mobiel (die overlapt met MobileBottomNav)
- In plaats daarvan komt de `BusinessAIAssistant` bovenaan de pagina op mobiel, direct onder de notificatiebel -- als compacte zoekbalk
- De `NotificationBell` en AI-balk worden samen in een nette mobiele header geplaatst

```text
Mobiel:
+----------------------------------+
| [AI zoekbalk...] [Notificatie]   |  header
|                                  |
|  Dashboard-inhoud                |  main (scrollbaar)
|                                  |
+----------------------------------+
| [Dashboard] [Boekingen] [...]    |  MobileBottomNav (globaal)
+----------------------------------+

Desktop (ongewijzigd):
+--------+---------------------------+
| Sidebar| [AI zoekbalk] [Notif]    |
|        | Dashboard-inhoud          |
+--------+---------------------------+
```

### 2. BusinessDashboard.tsx -- Mobiel-geoptimaliseerde layout

- **Titel + CTA**: Op mobiel wordt de "Nieuwe Rit" knop full-width onder de titel i.p.v. naast elkaar
- **KPI-kaarten**: Horizontaal scrollbare rij op mobiel (`flex overflow-x-auto snap-x`) in plaats van een grid, zodat ze compact naast elkaar passen
- **Snelkoppelingen**: 2-koloms grid op mobiel i.p.v. 3-koloms, met compactere padding
- **Recente ritten**: Gestapelde layout per rit (datum + locatie boven, status + prijs onder) i.p.v. een lange horizontale rij die afgekapt wordt
- Bottom padding verhogen naar `pb-24` om ruimte te laten voor de MobileBottomNav

### 3. MobileBottomNav.tsx -- Business-navigatie consistent houden

De bestaande business-navigatie items (Dashboard, Boekingen, Facturen, Profiel) zijn al correct gedefinieerd. Geen wijzigingen nodig hier.

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/business/BusinessLayout.tsx` | Sidebar verbergen op mobiel, AI-balk van floating bottom naar inline top, bottom padding aanpassen |
| `src/pages/business/BusinessDashboard.tsx` | KPI-kaarten horizontaal scrollbaar, snelkoppelingen 2-koloms, recente ritten gestapeld, titel/CTA gestapeld |

## Technisch detail: BusinessLayout

```text
Op mobiel:
- Sidebar: verborgen (hidden md:flex)
- AI-balk: bovenaan naast NotificationBell (niet meer floating onderaan)
- Main padding: pb-24 voor ruimte onder MobileBottomNav
- SidebarProvider wordt niet meer gebruikt op mobiel (geen sidebar nodig)

Op desktop:
- Ongewijzigd: sidebar + AI-balk in header + content
```

## Technisch detail: BusinessDashboard recente ritten

Elke rit-rij verandert op mobiel van horizontaal (datum | locatie -> | status | prijs) naar gestapeld:

```text
+----------------------------------+
| 5 feb 14:30                      |
| Gent Centrum -> Brussels Airport |
| [Airport]  Completed       €116  |
+----------------------------------+
```

Dit voorkomt afkapping en is makkelijker leesbaar op een smal scherm.

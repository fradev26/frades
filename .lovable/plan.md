

# Tabs en containers overflow fix (mobiel)

## Probleem

Op mobiele apparaten (vooral smaller schermen) lopen de TabsList-componenten buiten het scherm. Dit komt doordat:

1. De Radix UI `TabsList` standaard `inline-flex` gebruikt, wat de container kan laten groeien voorbij de ouder-breedte
2. De ouder-containers geen `overflow-hidden` of `min-w-0` hebben om dit te beperken

Zichtbaar op:
- **Homepage** (ingelogd): "FradeX assistent" / "Book" tabs
- **Activity pagina**: "Planned" / "Completed" tabs

## Oplossing

### 1. `src/components/ui/tabs.tsx` (root fix)

De `TabsList` component krijgt standaard `overflow-hidden` en `max-w-full` in de base classnames. Dit lost het probleem op voor **alle** tabs in de hele applicatie in een keer.

Wijziging: voeg `overflow-hidden max-w-full` toe aan de standaard className van TabsList.

### 2. `src/components/layout/MobileBottomNav.tsx`

De header-container (met de Tabs) heeft geen breedte-beperking. Voeg `overflow-hidden` toe aan de header-wrapper zodat kinderen niet breder kunnen worden dan het scherm.

### 3. `src/pages/portal/Activity.tsx`

De container `max-w-2xl` zou voldoende moeten zijn, maar de `TabsList` overflow wordt opgelost door fix #1.

## Technische details

| Bestand | Wijziging |
|---------|-----------|
| `src/components/ui/tabs.tsx` | `overflow-hidden max-w-full` toevoegen aan TabsList base classes |
| `src/components/layout/MobileBottomNav.tsx` | `overflow-hidden` toevoegen aan de header div die de Tabs bevat |


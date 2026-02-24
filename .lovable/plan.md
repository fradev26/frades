

# Fix: Transparant FradeX overlay op mobiel

## Probleem

De fullscreen FradeX-chat op mobiel voor ingelogde klanten mist een achtergrondkleur. Hierdoor is de homepage-inhoud (hero-tekst, boekingsformulier) zichtbaar achter de chat-interface, wat het onbruikbare resultaat oplevert dat op de screenshot te zien is.

## Oorzaak

Het business-dashboard doet het goed omdat het `bg-background` heeft op de container (BusinessLayout.tsx, regel 75). De klantversie in MobileBottomNav.tsx mist deze achtergrondkleur.

## Oplossing

Twee kleine wijzigingen:

### 1. MobileBottomNav.tsx
De fullscreen container voor ingelogde klanten (regel 94) aanpassen van:
```
<div className="fixed inset-0 z-50 md:hidden flex flex-col">
```
naar:
```
<div className="fixed inset-0 z-50 md:hidden flex flex-col bg-background">
```

### 2. CustomerAIAssistant.tsx
Het scrollgebied van de inline-variant een achtergrondkleur geven zodat het volledig dekkend is, ook als het als losse component wordt gebruikt.

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | `bg-background` toevoegen aan de fullscreen container |
| `src/components/ai/CustomerAIAssistant.tsx` | `bg-background` toevoegen aan het scrollgebied van de inline-variant |


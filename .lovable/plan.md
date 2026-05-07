## Doel
Het rit-aanmaak-venster van de chauffeur-app moet als full-page scherm verschijnen in plaats van als een onderaan-swipebare drawer.

## Wijziging
In `src/components/driver/QuickBookRideSheet.tsx`:

- Vervang de `Drawer` wrapper door een full-screen `Dialog` met een vaste `DialogContent` die het hele scherm vult (`fixed inset-0`, geen max-width, geen swipe-to-dismiss).
- Behoud de FAB-knop (floating Plus-button) als trigger.
- Header: sticky bovenaan met titel + X-sluitknop, respecteert `pt-safe`.
- Body: scrollbaar (`overflow-y-auto`, `flex-1`), behoudt huidige formuliervelden.
- Footer: sticky onderaan met de submit + annuleer-knoppen, respecteert `pb-safe`.
- Verwijder `DrawerHeader/DrawerFooter/DrawerClose/DrawerContent/Drawer/DrawerTrigger` imports en gebruik `Dialog*` equivalenten + een gewone close button met `X` icoon.

## Technische details
- `DialogContent` krijgt classes: `max-w-none w-screen h-screen sm:max-w-none p-0 gap-0 rounded-none border-0 flex flex-col` zodat het full-screen rendert in plaats van standaard centered modal.
- Scrollcontainer: `<div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">`.
- Footer: `<div className="border-t bg-background px-4 py-3 pb-safe space-y-2">`.
- Header: `<div className="sticky top-0 bg-background border-b px-4 py-3 pt-safe flex items-center justify-between">` met titel en `<DialogClose>` knop.

Geen andere bestanden, geen DB- of edge function wijzigingen.

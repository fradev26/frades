# Vergeten ritten afronden vanuit het Ritten-tabblad

## Doel
Chauffeurs kunnen een rit die ze vergeten zijn af te ronden (status nog "geaccepteerd" of "bezig" terwijl de rit al geweest is) alsnog afronden vanuit het Ritten-tabblad van de chauffeursapp.

## Wijzigingen

### 1. `ScheduleRideDetailDialog.tsx` — knop "Rit afronden"
- Toon een groene knop **"Rit afronden"** in het ritdetail-venster wanneer:
  - status `accepted` of `in_progress` is (niet `pending`, `completed`, `cancelled`), én
  - de ophaaltijd in het verleden ligt (vergeten af te ronden).
- De knop opent de bestaande `RideCompletionSheet` (zelfde flow als op het dag-tabblad: prijs aanpassen, betaalmethode kiezen, FRADES-referentie, rit op "completed" zetten).
- Na succesvol afronden: detailvenster sluiten en de week- en daglijsten verversen (invalidate `driver-rides-week` en `driver-rides`).

### 2. Vertalingen
- Nieuwe sleutel `completion.endRide` bestaat al ("End ride" / "Rit beëindigen"); voeg indien nodig NL-label "Rit afronden" toe in `nl/driver.json`.

## Niet gewijzigd
- Annuleerknop en bestaande permissies blijven onaangetast.
- Geen wijzigingen aan admin- of klantzijde.



## Betalingsmededeling genereren bij QR/Kaart betaling

### Probleem
Wanneer een chauffeur een quick ride afrondt met QR-code of kaartbetaling, is er geen gestructureerde mededeling die bij de betaling vermeld moet worden. Dit maakt het moeilijk om betalingen achteraf te matchen met ritten.

### Aanpak

**In `RideCompletionSheet.tsx`:**

1. Genereer automatisch een betalingsmededeling op basis van het ride-ID en het bedrag, in het formaat:
   ```
   FRADES-{laatste 6 tekens ride ID}-{bedrag}
   ```
   Voorbeeld: `FRADES-A1B2C3-€25.50`

2. Toon de mededeling als een opvallend blok (gekopieerd naar klembord met 1 tik) zodra de chauffeur QR of Kaart selecteert. Bij Cash wordt het blok niet getoond.

3. Voeg een "Kopieer" knop toe zodat de chauffeur de mededeling snel kan kopiëren.

### Wijzigingen

**Bestand: `src/components/driver/RideCompletionSheet.tsx`**
- Voeg een `useMemo` toe die de mededeling genereert op basis van `ride.id` en `finalPrice`
- Toon een visueel blok met de mededeling tussen de betaalmethode-selectie en de statusbalk, alleen wanneer `selectedPayment` gelijk is aan `"qr"` of `"card"`
- Voeg een kopieerknop toe met `navigator.clipboard.writeText()` en een toast-bevestiging
- Import `Copy` icoon van lucide-react

